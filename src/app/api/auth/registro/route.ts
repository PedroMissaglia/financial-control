import { NextResponse } from 'next/server';

import { RegraNegocioError } from '@/application/errors';
import { autenticar, criarUsuario, validarSenhaNova } from '@/application/usuarios';
import { defaultProfile } from '@/data/dashboard-profile';
import { nestFetch } from '@/infrastructure/nest/client';
import { criarUsuarioRepository } from '@/infrastructure/nest/usuario-repository';
import { sessionFromLogin } from '@/infrastructure/session/seal';
import { erroHttp, gravarSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let nome = '';
  let email = '';
  let senha = '';
  try {
    const body = (await request.json()) as { nome?: unknown; email?: unknown; senha?: unknown };
    nome = typeof body.nome === 'string' ? body.nome : '';
    email = typeof body.email === 'string' ? body.email : '';
    senha = typeof body.senha === 'string' ? body.senha : '';
  } catch {
    return NextResponse.json({ message: 'Dados inválidos' }, { status: 400 });
  }

  try {
    validarSenhaNova(senha);
    const repositorio = criarUsuarioRepository();
    const usuario = await criarUsuario(repositorio, { nome, email, senha });
    const login = await autenticar(repositorio, email, senha);
    if (login) {
      await nestFetch('/profiles', {
        method: 'POST',
        token: login.accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(defaultProfile(usuario.id)),
      });
    }

    const response = NextResponse.json({ usuario: login?.usuario ?? usuario });
    if (!login) return response;
    const comSessao = await gravarSessao(response, sessionFromLogin(login.usuario, login));
    return comSessao ?? response;
  } catch (error) {
    if (error instanceof RegraNegocioError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    const mapped = erroHttp(error);
    return NextResponse.json({ message: mapped.message }, { status: mapped.status });
  }
}
