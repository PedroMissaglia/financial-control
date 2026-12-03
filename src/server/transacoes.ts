import 'server-only';

import { obterTransacao } from '@/application/transacoes';
import type { Transacao } from '@/domain/transacao';
import { criarTransacaoRepository } from '@/infrastructure/nest/transacao-repository';
import { erroHttp, lerSessao } from '@/server/http';

interface Resultado {
  success: boolean;
  data?: Transacao;
  message?: string;
  status?: number;
}

export async function fetchTransacaoById(id: string): Promise<Resultado> {
  const session = await lerSessao();
  if (!session) {
    return { success: false, status: 401, message: 'Não autenticado' };
  }

  try {
    const data = await obterTransacao(criarTransacaoRepository(session.accessToken), session.usuario.id, id);
    return { success: true, data, status: 200 };
  } catch (error) {
    const mapped = erroHttp(error);
    return { success: false, status: mapped.status, message: mapped.message };
  }
}
