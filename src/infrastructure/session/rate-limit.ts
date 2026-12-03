const MAX_FALHAS = 5;
const ESPERA_MS = 15_000;

interface Tentativa {
  falhas: number;
  ate: number;
}

const tentativas = new Map<string, Tentativa>();

export function chaveLogin(request: Request, email: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || 'local';
  return `${ip}:${email.trim().toLowerCase()}`;
}

export function loginBloqueado(chave: string): boolean {
  const item = tentativas.get(chave);
  if (!item || item.falhas < MAX_FALHAS) return false;
  if (item.ate <= Date.now()) {
    tentativas.delete(chave);
    return false;
  }
  return true;
}

export function registrarFalhaLogin(chave: string): void {
  const item = tentativas.get(chave) ?? { falhas: 0, ate: 0 };
  item.falhas += 1;
  if (item.falhas >= MAX_FALHAS) item.ate = Date.now() + ESPERA_MS;
  tentativas.set(chave, item);
}

export function limparFalhasLogin(chave: string): void {
  tentativas.delete(chave);
}
