import 'server-only';

import { RegraNegocioError } from '@/application/errors';
import type { LoginResult, UsuarioRepository } from '@/domain/repositories';
import type { NovoUsuario, Usuario, UsuarioPublico } from '@/domain/usuario';
import { toUsuarioPublico } from '@/domain/usuario';
import { nestFetch } from '@/infrastructure/nest/client';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  usuario: UsuarioPublico;
}

async function mensagemCurta(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    if (typeof message === 'string' && message.length > 0 && message.length <= 140) return message;
  } catch {
    /* ignore */
  }
  return 'Não foi possível concluir o cadastro';
}

export function criarUsuarioRepository(): UsuarioRepository {
  return {
    async autenticar(email, senha): Promise<LoginResult | null> {
      const response = await nestFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
      });
      if (response.status === 401 || response.status === 400) return null;
      if (!response.ok) throw new Error('Falha ao autenticar');
      const data = (await response.json()) as LoginResponse;
      return {
        usuario: data.usuario,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresIn: data.expiresIn,
      };
    },
    async criar(novo: NovoUsuario): Promise<UsuarioPublico> {
      const response = await nestFetch('/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(novo),
      });
      if (!response.ok) throw new RegraNegocioError(await mensagemCurta(response));
      const criado = (await response.json()) as Usuario;
      return toUsuarioPublico(criado);
    },
  };
}
