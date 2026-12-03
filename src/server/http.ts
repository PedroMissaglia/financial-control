import 'server-only';

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { AcessoNegadoError, NaoEncontradoError, RegraNegocioError } from '@/application/errors';
import {
  openSession,
  sealSession,
  SESSION_COOKIE,
  sessionCookieOptions,
  type SessionPayload,
} from '@/infrastructure/session/seal';

export async function lerSessao(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return openSession(jar.get(SESSION_COOKIE)?.value);
}

export async function gravarSessao(response: NextResponse, session: SessionPayload): Promise<NextResponse | null> {
  const sealed = await sealSession(session);
  if (!sealed) return null;
  const maxAge = Math.max(1, Math.floor((session.exp - Date.now()) / 1000));
  response.cookies.set(SESSION_COOKIE, sealed, sessionCookieOptions(maxAge));
  response.cookies.set('fincontrol_uid', '', { path: '/', maxAge: 0 });
  response.cookies.set('fincontrol_at', '', { path: '/', maxAge: 0 });
  return response;
}

export function apagarSessao(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  response.cookies.set('fincontrol_uid', '', { path: '/', maxAge: 0 });
  response.cookies.set('fincontrol_at', '', { path: '/', maxAge: 0 });
  return response;
}

export function erroHttp(error: unknown): { status: number; message: string } {
  if (error instanceof AcessoNegadoError) return { status: 403, message: error.message };
  if (error instanceof NaoEncontradoError) return { status: 404, message: error.message };
  if (error instanceof RegraNegocioError) return { status: 400, message: error.message };
  return { status: 503, message: 'Não foi possível conectar à API' };
}
