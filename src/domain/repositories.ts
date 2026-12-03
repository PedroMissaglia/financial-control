import type { FiltroTransacao, NovaTransacao, Transacao } from '@/domain/transacao';
import type { NovoUsuario, UsuarioPublico } from '@/domain/usuario';

export interface TransacoesPage {
  items: Transacao[];
  total: number;
  page: number;
  pageSize: number;
  totalUnfiltered: number;
}

export interface ListarTransacoesQuery {
  usuarioId: string;
  page?: number;
  pageSize?: number;
  filtros?: FiltroTransacao;
}

export interface TransacaoRepository {
  listar(query: ListarTransacoesQuery): Promise<TransacoesPage>;
  buscarPorId(id: string, usuarioId: string): Promise<Transacao | null>;
  criar(transacao: NovaTransacao): Promise<Transacao>;
  atualizar(id: string, transacao: NovaTransacao): Promise<Transacao>;
  excluir(id: string): Promise<void>;
}

export interface LoginResult {
  usuario: UsuarioPublico;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface UsuarioRepository {
  autenticar(email: string, senha: string): Promise<LoginResult | null>;
  criar(novo: NovoUsuario): Promise<UsuarioPublico>;
}
