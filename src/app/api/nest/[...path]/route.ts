import { NextResponse } from 'next/server';

import { nestFetch } from '@/infrastructure/nest/client';
import { lerSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

interface Contexto {
  params: Promise<{ path: string[] }>;
}

const BLOQUEADOS = [/^transacoes(?:\/|$)/, /^auth(?:\/|$)/, /^usuarios(?:\/|$)/];

function caminhoPermitido(path: string): boolean {
  return !BLOQUEADOS.some(regra => regra.test(path));
}

export async function GET(request: Request, context: Contexto) {
  return encaminhar(request, context, 'GET');
}

export async function POST(request: Request, context: Contexto) {
  return encaminhar(request, context, 'POST');
}

export async function PUT(request: Request, context: Contexto) {
  return encaminhar(request, context, 'PUT');
}

export async function PATCH(request: Request, context: Contexto) {
  return encaminhar(request, context, 'PATCH');
}

export async function DELETE(request: Request, context: Contexto) {
  return encaminhar(request, context, 'DELETE');
}

async function encaminhar(request: Request, context: Contexto, method: string) {
  const session = await lerSessao();
  if (!session) return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });

  const { path: partes } = await context.params;
  const path = partes.map(parte => decodeURIComponent(parte)).join('/');
  if (!caminhoPermitido(path)) {
    return NextResponse.json({ message: 'Caminho não disponível' }, { status: 404 });
  }

  if (path.startsWith('profiles/')) {
    const id = path.split('/')[1] ?? '';
    if (id !== session.usuario.id) {
      return NextResponse.json({ message: 'Você não pode acessar este perfil' }, { status: 403 });
    }
  }

  const search = new URL(request.url).search;
  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('Content-Type', contentType);

  let body: string | undefined;
  if (method !== 'GET' && method !== 'DELETE') {
    const texto = await request.text();
    body = texto ? forcarDono(path, texto, session.usuario.id) : undefined;
  }

  const response = await nestFetch(`/${path}${search}`, {
    method,
    token: session.accessToken,
    headers,
    body,
  });

  const payload = await response.text();
  return new NextResponse(payload, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
  });
}

function forcarDono(path: string, texto: string, usuarioId: string): string {
  if (!path.startsWith('profiles')) return texto;
  try {
    const json = JSON.parse(texto) as Record<string, unknown>;
    json.usuarioId = usuarioId;
    if (typeof json.id === 'string') json.id = usuarioId;
    return JSON.stringify(json);
  } catch {
    return texto;
  }
}
