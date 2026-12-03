import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

import { type EntradaTransacao,excluirTransacao, obterTransacao, salvarTransacao } from '@/application/transacoes';
import { criarTransacaoRepository, tagTransacoes } from '@/infrastructure/nest/transacao-repository';
import { erroHttp, lerSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

interface Contexto {
  params: Promise<{ id: string }>;
}

function entradaDe(body: unknown): EntradaTransacao | null {
  if (!body || typeof body !== 'object') return null;
  const item = body as EntradaTransacao;
  return {
    tipo: item.tipo,
    valor: item.valor,
    data: item.data,
    hora: item.hora,
    descricao: item.descricao,
    categoria: item.categoria,
    anexo: item.anexo ?? null,
  };
}

export async function GET(_request: Request, context: Contexto) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
  const { id } = await context.params;

  try {
    const transacao = await obterTransacao(criarTransacaoRepository(session.accessToken), session.usuario.id, id);
    return NextResponse.json(transacao);
  } catch (error) {
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}

export async function PUT(request: Request, context: Contexto) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
  const { id } = await context.params;
  const entrada = entradaDe(await request.json().catch(() => null));
  if (!entrada) return NextResponse.json({ message: 'Dados inválidos' }, { status: 400 });

  try {
    const atualizada = await salvarTransacao(
      criarTransacaoRepository(session.accessToken),
      session.usuario.id,
      entrada,
      id,
    );
    revalidateTag(tagTransacoes(session.usuario.id), 'max');
    return NextResponse.json(atualizada);
  } catch (error) {
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}

export async function DELETE(_request: Request, context: Contexto) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
  const { id } = await context.params;

  try {
    await excluirTransacao(criarTransacaoRepository(session.accessToken), session.usuario.id, id);
    revalidateTag(tagTransacoes(session.usuario.id), 'max');
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}
