import { NextResponse } from 'next/server';

import { lerSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await lerSessao();
  if (!session) {
    return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
  }
  return NextResponse.json({ usuario: session.usuario });
}
