export interface Usuario {
  id: string;
  nome: string;
  email: string;
  senha: string;
}

export type UsuarioPublico = Omit<Usuario, 'senha'>;

export type NovoUsuario = Omit<Usuario, 'id'>;

export const SENHA_MIN_LENGTH = 8;

export function toUsuarioPublico(usuario: Usuario): UsuarioPublico {
  return { id: usuario.id, nome: usuario.nome, email: usuario.email };
}
