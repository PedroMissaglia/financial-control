import { cache } from 'react';

import type { ListarTransacoesQuery, TransacaoRepository, TransacoesPage } from '@/domain/repositories';
import type { NovaTransacao, Transacao } from '@/domain/transacao';
import { adaptarPagina, adaptarTransacao } from '@/infrastructure/nest/adapter';
import { nestFetch } from '@/infrastructure/nest/client';

function tagDoUsuario(usuarioId: string): string {
  return `transacoes:${usuarioId}`;
}

function queryString(query: ListarTransacoesQuery): string {
  const search = new URLSearchParams();
  search.set('usuarioId', query.usuarioId);
  if (query.page != null) search.set('page', String(Math.max(1, query.page)));
  if (query.pageSize != null) search.set('pageSize', String(query.pageSize));

  const filtros = query.filtros;
  if (filtros) {
    const busca = filtros.busca.trim();
    if (busca) search.set('busca', busca);
    if (filtros.tipo) search.set('tipo', filtros.tipo);
    if (filtros.categoria) search.set('categoria', filtros.categoria);
    if (filtros.dataInicio) search.set('dataInicio', filtros.dataInicio);
    if (filtros.dataFim) search.set('dataFim', filtros.dataFim);
    if (filtros.valorMin != null) search.set('valorMin', String(filtros.valorMin));
    if (filtros.valorMax != null) search.set('valorMax', String(filtros.valorMax));
  }

  return search.toString();
}

const listarCached = cache(async (token: string, chave: string): Promise<TransacoesPage> => {
  const query = JSON.parse(chave) as ListarTransacoesQuery;
  const response = await nestFetch(`/transacoes?${queryString(query)}`, {
    token,
    tags: [tagDoUsuario(query.usuarioId)],
  });
  if (!response.ok) {
    throw new Error('Falha ao listar transações');
  }
  return adaptarPagina(await response.json());
});

const buscarCached = cache(async (token: string, id: string, usuarioId: string): Promise<Transacao | null> => {
  const response = await nestFetch(`/transacoes/${encodeURIComponent(id)}?usuarioId=${encodeURIComponent(usuarioId)}`, {
    token,
    tags: [tagDoUsuario(usuarioId)],
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Falha ao buscar transação');
  return adaptarTransacao(await response.json());
});

async function escrever(token: string, path: string, method: 'POST' | 'PUT', body: unknown): Promise<Transacao> {
  const response = await nestFetch(path, {
    method,
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Falha ao salvar transação');
  const transacao = adaptarTransacao(await response.json());
  if (!transacao) throw new Error('Resposta inválida da API');
  return transacao;
}

export function criarTransacaoRepository(token: string): TransacaoRepository {
  return {
    listar(query) {
      return listarCached(token, JSON.stringify(query));
    },
    buscarPorId(id, usuarioId) {
      return buscarCached(token, id, usuarioId);
    },
    criar(transacao: NovaTransacao) {
      return escrever(token, '/transacoes', 'POST', transacao);
    },
    atualizar(id, transacao) {
      return escrever(token, `/transacoes/${encodeURIComponent(id)}`, 'PUT', { ...transacao, id });
    },
    async excluir(id) {
      const response = await nestFetch(`/transacoes/${encodeURIComponent(id)}`, { method: 'DELETE', token });
      if (!response.ok) throw new Error('Falha ao excluir transação');
    },
  };
}

export function tagTransacoes(usuarioId: string): string {
  return tagDoUsuario(usuarioId);
}
