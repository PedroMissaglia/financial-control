export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`/api/nest${path}`, {
    ...init,
    credentials: 'include',
    cache: 'no-store',
  });
}

export async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(', ');
    if (typeof body.message === 'string' && body.message) return body.message;
  } catch {
    /* ignore */
  }
  return response.statusText || 'Erro na requisição';
}
