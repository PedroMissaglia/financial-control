import type { UsuarioPublico } from '@/domain/usuario';

export const SESSION_COOKIE = 'fincontrol_session';
const MIN_SECRET = 32;

export interface SessionPayload {
  usuario: UsuarioPublico;
  accessToken: string;
  refreshToken: string;
  exp: number;
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: Math.max(1, Math.floor(maxAgeSeconds)),
  };
}

function readSecret(): string | null {
  const value = process.env.SESSION_SECRET?.trim();
  if (!value || value.length < MIN_SECRET) return null;
  return value;
}

async function deriveKey(secret: string, usage: 'enc' | 'mac'): Promise<CryptoKey> {
  const material = new TextEncoder().encode(`${usage}:${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', material);
  if (usage === 'enc') {
    return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }
  return crypto.subtle.importKey('raw', hash, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function asBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy;
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const size = parts.reduce((total, part) => total + part.byteLength, 0);
  const out = new Uint8Array(new ArrayBuffer(size));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function base64UrlToBytes(value: string): Uint8Array | null {
  try {
    const padded = value.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

export async function sealSession(payload: SessionPayload): Promise<string | null> {
  const secret = readSecret();
  if (!secret) return null;

  const encKey = await deriveKey(secret, 'enc');
  const macKey = await deriveKey(secret, 'mac');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, encKey, plaintext));
  const body = concat([iv, ciphertext]);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', macKey, body));
  return bytesToBase64Url(concat([signature, body]));
}

export async function openSession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const secret = readSecret();
  if (!secret) return null;

  const bytes = base64UrlToBytes(token);
  if (!bytes || bytes.length < 32 + 12 + 16) return null;

  try {
    const encKey = await deriveKey(secret, 'enc');
    const macKey = await deriveKey(secret, 'mac');
    const signature = asBytes(bytes.subarray(0, 32));
    const body = asBytes(bytes.subarray(32));
    const intact = await crypto.subtle.verify('HMAC', macKey, signature, body);
    if (!intact) return null;

    const iv = asBytes(body.subarray(0, 12));
    const ciphertext = asBytes(body.subarray(12));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, encKey, ciphertext);
    const parsed = JSON.parse(new TextDecoder().decode(plain)) as SessionPayload;
    if (!parsed?.usuario?.id || !parsed.accessToken || !parsed.refreshToken || typeof parsed.exp !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function sessionFromLogin(
  usuario: UsuarioPublico,
  tokens: { accessToken: string; refreshToken: string; expiresIn: number },
): SessionPayload {
  return {
    usuario,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    exp: Date.now() + tokens.expiresIn * 1000,
  };
}
