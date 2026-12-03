import { RegraNegocioError } from '@/application/errors';
import type { LoginResult, UsuarioRepository } from '@/domain/repositories';
import type { NovoUsuario, UsuarioPublico } from '@/domain/usuario';
import { SENHA_MIN_LENGTH } from '@/domain/usuario';

export function validarSenhaNova(senha: string): void {
  if (senha.trim().length < SENHA_MIN_LENGTH) {
    throw new RegraNegocioError(`A senha deve ter ao menos ${SENHA_MIN_LENGTH} caracteres`);
  }
}

export async function autenticar(
  repositorio: UsuarioRepository,
  email: string,
  senha: string,
): Promise<LoginResult | null> {
  return repositorio.autenticar(email.trim().toLowerCase(), senha);
}

export async function criarUsuario(repositorio: UsuarioRepository, novo: NovoUsuario): Promise<UsuarioPublico> {
  validarSenhaNova(novo.senha);
  return repositorio.criar({
    nome: novo.nome.trim(),
    email: novo.email.trim().toLowerCase(),
    senha: novo.senha,
  });
}
