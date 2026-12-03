import type { NovaTransacao, Transacao } from '@/data/transacoes';
import { normalizarTransacao } from '@/data/transacoes';
import { notifyTransacoesChanged } from '@/lib/mf-events';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  status?: number;
}

export type EntradaTransacaoCliente = Omit<NovaTransacao, 'usuarioId'>;

async function bff(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, { ...init, credentials: 'include', cache: 'no-store' });
}

async function mensagem(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    if (typeof body.message === 'string' && body.message) return body.message;
  } catch {
    /* corpo vazio */
  }
  return fallback;
}

function comoLista(json: unknown): Transacao[] {
  if (Array.isArray(json)) return json.map(item => normalizarTransacao(item as Transacao));
  if (json && typeof json === 'object' && Array.isArray((json as { items?: Transacao[] }).items)) {
    return (json as { items: Transacao[] }).items.map(normalizarTransacao);
  }
  return [];
}

export async function fetchTransacoes(): Promise<ApiResponse<Transacao[]>> {
  try {
    const response = await bff('/api/transacoes');
    if (!response.ok) {
      return { success: false, message: 'Erro ao carregar transações', status: response.status };
    }
    return { success: true, data: comoLista(await response.json()) };
  } catch (error) {
    console.error('Erro ao buscar transações:', error);
    return { success: false, message: 'Não foi possível conectar à API', status: 0 };
  }
}

export async function createTransacao(transacao: EntradaTransacaoCliente): Promise<ApiResponse<Transacao>> {
  try {
    const response = await bff('/api/transacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transacao),
    });
    if (!response.ok) {
      return { success: false, message: await mensagem(response, 'Erro ao salvar transação'), status: response.status };
    }
    notifyTransacoesChanged();
    return { success: true, data: normalizarTransacao((await response.json()) as Transacao) };
  } catch (error) {
    console.error('Erro ao criar transação:', error);
    return { success: false, message: 'Não foi possível conectar à API' };
  }
}

export async function updateTransacao(id: string, transacao: EntradaTransacaoCliente): Promise<ApiResponse<Transacao>> {
  try {
    const response = await bff(`/api/transacoes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transacao),
    });
    if (!response.ok) {
      return { success: false, message: await mensagem(response, 'Erro ao salvar transação'), status: response.status };
    }
    notifyTransacoesChanged();
    return { success: true, data: normalizarTransacao((await response.json()) as Transacao) };
  } catch (error) {
    console.error('Erro ao atualizar transação:', error);
    return { success: false, message: 'Não foi possível conectar à API' };
  }
}

export async function deleteTransacao(id: string): Promise<ApiResponse<void>> {
  try {
    const response = await bff(`/api/transacoes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!response.ok) {
      return { success: false, message: await mensagem(response, 'Erro ao excluir transação'), status: response.status };
    }
    notifyTransacoesChanged();
    return { success: true };
  } catch (error) {
    console.error('Erro ao excluir transação:', error);
    return { success: false, message: 'Não foi possível conectar à API' };
  }
}
