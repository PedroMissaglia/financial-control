import type { NovoUsuario, UsuarioPublico } from '@/data/usuarios';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

const CREDENCIAIS_INVALIDAS = 'E-mail ou senha inválidos';

export async function autenticar(email: string, senha: string): Promise<ApiResponse<UsuarioPublico>> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: email.trim().toLowerCase(), senha }),
    });

    if (response.status === 429) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return { success: false, message: body?.message ?? 'Muitas tentativas. Aguarde um momento.' };
    }

    if (!response.ok) {
      return { success: false, message: CREDENCIAIS_INVALIDAS };
    }

    const data = (await response.json()) as { usuario: UsuarioPublico };
    return { success: true, data: data.usuario };
  } catch (error) {
    console.error('Erro ao autenticar:', error);
    return { success: false, message: 'Não foi possível conectar à API' };
  }
}

export async function criarUsuario(novo: NovoUsuario): Promise<ApiResponse<UsuarioPublico>> {
  try {
    const response = await fetch('/api/auth/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        nome: novo.nome.trim(),
        email: novo.email.trim().toLowerCase(),
        senha: novo.senha,
      }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return { success: false, message: body?.message ?? 'Não foi possível criar a conta' };
    }

    const data = (await response.json()) as { usuario: UsuarioPublico };
    return { success: true, data: data.usuario };
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    return { success: false, message: 'Não foi possível conectar à API' };
  }
}
