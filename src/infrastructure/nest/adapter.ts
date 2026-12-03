import type { TransacoesPage } from '@/domain/repositories';
import { normalizarTransacao, type Transacao } from '@/domain/transacao';

export function adaptarTransacao(json: unknown): Transacao | null {
  if (!json || typeof json !== 'object') return null;
  const item = json as Partial<Transacao>;
  if (typeof item.id !== 'string' || typeof item.usuarioId !== 'string' || typeof item.tipo !== 'string') {
    return null;
  }
  return normalizarTransacao(item as Transacao);
}

export function adaptarPagina(json: unknown): TransacoesPage {
  if (Array.isArray(json)) {
    const items = json.map(adaptarTransacao).filter((item): item is Transacao => item !== null);
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: items.length,
      totalUnfiltered: items.length,
    };
  }

  if (json && typeof json === 'object' && Array.isArray((json as TransacoesPage).items)) {
    const page = json as TransacoesPage;
    const items = page.items.map(item => adaptarTransacao(item)).filter((item): item is Transacao => item !== null);
    return {
      items,
      total: Number(page.total) || items.length,
      page: Math.max(1, Number(page.page) || 1),
      pageSize: Number(page.pageSize) || items.length,
      totalUnfiltered: Number(page.totalUnfiltered) || items.length,
    };
  }

  return { items: [], total: 0, page: 1, pageSize: 0, totalUnfiltered: 0 };
}
