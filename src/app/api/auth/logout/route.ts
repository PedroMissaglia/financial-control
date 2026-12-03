import { NextResponse } from 'next/server';

import { logoutSession } from '@/infrastructure/session/refresh';
import { apagarSessao, lerSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function POST() {
  const session = await lerSessao();
  if (session) await logoutSession(session);
  return apagarSessao(NextResponse.json({ ok: true }));
}
