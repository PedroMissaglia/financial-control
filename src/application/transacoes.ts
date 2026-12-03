import { AcessoNegadoError, NaoEncontradoError, RegraNegocioError } from '@/application/errors';
import type { ListarTransacoesQuery, TransacaoRepository, TransacoesPage } from '@/domain/repositories';
import type { NovaTransacao, TipoTransacao, Transacao } from '@/domain/transacao';

const TIPOS: TipoTransacao[] = ['deposito', 'transferencia', 'saque', 'pagamento'];

export interface EntradaTransacao {
  tipo: TipoTransacao;
  valor: number;
  data: string;
  hora?: string;
  descricao: string;
  categoria: NovaTransacao['categoria'];
  anexo?: NovaTransacao['anexo'];
}

export function validarTransacao(entrada: Pick<EntradaTransacao, 'tipo' | 'valor'>): void {
  if (typeof entrada.valor !== 'number' || !(entrada.valor > 0)) {
    throw new RegraNegocioError('O valor deve ser maior que zero');
  }
  if (!TIPOS.includes(entrada.tipo)) {
    throw new RegraNegocioError('Tipo de transação inválido');
  }
}

function paraNova(usuarioId: string, entrada: EntradaTransacao): NovaTransacao {
  return {
    usuarioId,
    tipo: entrada.tipo,
    valor: entrada.valor,
    data: entrada.data,
    hora: entrada.hora || '00:00:00',
    descricao: entrada.descricao,
    categoria: entrada.categoria,
    anexo: entrada.anexo ?? null,
  };
}

export async function listarTransacoes(
  repositorio: TransacaoRepository,
  usuarioId: string,
  query: Omit<ListarTransacoesQuery, 'usuarioId'>,
): Promise<TransacoesPage> {
  return repositorio.listar({ ...query, usuarioId });
}

export async function obterTransacao(
  repositorio: TransacaoRepository,
  usuarioId: string,
  id: string,
): Promise<Transacao> {
  const atual = await repositorio.buscarPorId(id, usuarioId);
  if (!atual || atual.usuarioId !== usuarioId) {
    throw new NaoEncontradoError();
  }
  return atual;
}

export async function salvarTransacao(
  repositorio: TransacaoRepository,
  usuarioId: string,
  entrada: EntradaTransacao,
  id?: string,
): Promise<Transacao> {
  validarTransacao(entrada);
  const payload = paraNova(usuarioId, entrada);

  if (!id) {
    return repositorio.criar(payload);
  }

  const atual = await repositorio.buscarPorId(id, usuarioId);
  if (!atual) throw new NaoEncontradoError();
  if (atual.usuarioId !== usuarioId) throw new AcessoNegadoError();
  return repositorio.atualizar(id, payload);
}

export async function excluirTransacao(
  repositorio: TransacaoRepository,
  usuarioId: string,
  id: string,
): Promise<void> {
  const atual = await repositorio.buscarPorId(id, usuarioId);
  if (!atual) throw new NaoEncontradoError();
  if (atual.usuarioId !== usuarioId) throw new AcessoNegadoError();
  await repositorio.excluir(id);
}
