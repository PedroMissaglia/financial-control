import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

import { type EntradaTransacao,listarTransacoes, salvarTransacao } from '@/application/transacoes';
import type { FiltroTransacao } from '@/domain/transacao';
import { criarTransacaoRepository, tagTransacoes } from '@/infrastructure/nest/transacao-repository';
import { erroHttp, lerSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

function numero(valor: string | null): number | null {
  if (!valor) return null;
  const parsed = Number(valor);
  return Number.isFinite(parsed) ? parsed : null;
}

function filtrosDe(search: URLSearchParams): FiltroTransacao {
  return {
    busca: search.get('busca') ?? '',
    tipo: search.get('tipo') ?? '',
    categoria: search.get('categoria') ?? '',
    dataInicio: search.get('dataInicio') ?? '',
    dataFim: search.get('dataFim') ?? '',
    valorMin: numero(search.get('valorMin')),
    valorMax: numero(search.get('valorMax')),
  };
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

export async function GET(request: Request) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });

  const search = new URL(request.url).searchParams;
  const page = search.get('page');
  const pageSize = search.get('pageSize');

  try {
    const data = await listarTransacoes(criarTransacaoRepository(session.accessToken), session.usuario.id, {
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      filtros: filtrosDe(search),
    });
    return NextResponse.json(data);
  } catch (error) {
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}

export async function POST(request: Request) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });

  const entrada = entradaDe(await request.json().catch(() => null));
  if (!entrada) return NextResponse.json({ message: 'Dados inválidos' }, { status: 400 });

  try {
    const criada = await salvarTransacao(criarTransacaoRepository(session.accessToken), session.usuario.id, entrada);
    revalidateTag(tagTransacoes(session.usuario.id), 'max');
    return NextResponse.json(criada, { status: 201 });
  } catch (error) {
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}
