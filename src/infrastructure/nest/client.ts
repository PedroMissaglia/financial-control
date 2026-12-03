import 'server-only';

import { nestBaseUrl } from '@/infrastructure/nest/base-url';

export { nestBaseUrl };

interface NestInit extends Omit<RequestInit, 'cache'> {
  token?: string;
  tags?: string[];
}

export async function nestFetch(path: string, init: NestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.token) headers.set('Authorization', `Bearer ${init.token}`);

  const { tags, ...rest } = init;
  delete rest.token;
  const method = (rest.method ?? 'GET').toUpperCase();
  const cached = method === 'GET' && tags && tags.length > 0;

  return fetch(`${nestBaseUrl()}${path}`, {
    ...rest,
    headers,
    signal: rest.signal ?? AbortSignal.timeout(8000),
    cache: cached ? 'force-cache' : 'no-store',
    ...(cached ? { next: { tags } } : {}),
  });
}
