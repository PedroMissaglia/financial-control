import { nestBaseUrl } from '@/infrastructure/nest/base-url';
import type { SessionPayload } from '@/infrastructure/session/seal';

const REFRESH_MARGIN_MS = 30_000;

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export function sessionNeedsRefresh(session: SessionPayload): boolean {
  return session.exp - Date.now() <= REFRESH_MARGIN_MS;
}

export async function refreshSession(session: SessionPayload): Promise<SessionPayload | null> {
  const response = await fetch(`${nestBaseUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as TokenResponse;
  return {
    usuario: session.usuario,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    exp: Date.now() + data.expiresIn * 1000,
  };
}

export async function logoutSession(session: SessionPayload): Promise<void> {
  try {
    await fetch(`${nestBaseUrl()}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: 'no-store',
    });
  } catch {
    /* o cookie local sai mesmo se o Nest não responder */
  }
}
