import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { refreshSession, sessionNeedsRefresh } from '@/infrastructure/session/refresh';
import { openSession, sealSession, SESSION_COOKIE, sessionCookieOptions } from '@/infrastructure/session/seal';

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/auth/registro']);

function isPublic(pathname: string) {
  return PUBLIC_PATHS.has(pathname);
}

function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}

function negar(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return clearSession(NextResponse.json({ message: 'Não autenticado' }, { status: 401 }));
  }
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('from', request.nextUrl.pathname);
  return clearSession(NextResponse.redirect(loginUrl));
}

function continuarComSessao(request: NextRequest, sealed: string, maxAge: number) {
  const headers = new Headers(request.headers);
  const partes = (headers.get('cookie') ?? '')
    .split(';')
    .map(parte => parte.trim())
    .filter(parte => parte && !parte.startsWith(`${SESSION_COOKIE}=`));
  partes.push(`${SESSION_COOKIE}=${sealed}`);
  headers.set('cookie', partes.join('; '));

  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(SESSION_COOKIE, sealed, sessionCookieOptions(maxAge));
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await openSession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    if (isPublic(pathname)) return NextResponse.next();
    return negar(request);
  }

  if (pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (!sessionNeedsRefresh(session)) {
    return NextResponse.next();
  }

  const renovada = await refreshSession(session).catch(() => null);
  if (!renovada) return negar(request);

  const sealed = await sealSession(renovada);
  if (!sealed) return negar(request);

  const maxAge = Math.max(1, Math.floor((renovada.exp - Date.now()) / 1000));
  return continuarComSessao(request, sealed, maxAge);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|mf-proxy/|.*\\..*).*)'],
};
