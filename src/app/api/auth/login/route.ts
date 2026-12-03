import { NextResponse } from 'next/server';

import { autenticar } from '@/application/usuarios';
import { criarUsuarioRepository } from '@/infrastructure/nest/usuario-repository';
import { chaveLogin, limparFalhasLogin, loginBloqueado, registrarFalhaLogin } from '@/infrastructure/session/rate-limit';
import { sessionFromLogin } from '@/infrastructure/session/seal';
import { gravarSessao } from '@/server/http';

export const dynamic = 'force-dynamic';

const CREDENCIAIS_INVALIDAS = 'E-mail ou senha inválidos';

export async function POST(request: Request) {
  let email = '';
  let senha = '';
  try {
    const body = (await request.json()) as { email?: unknown; senha?: unknown };
    email = typeof body.email === 'string' ? body.email : '';
    senha = typeof body.senha === 'string' ? body.senha : '';
  } catch {
    return NextResponse.json({ message: CREDENCIAIS_INVALIDAS }, { status: 400 });
  }

  const chave = chaveLogin(request, email);
  if (loginBloqueado(chave)) {
    return NextResponse.json({ message: 'Muitas tentativas. Aguarde um momento.' }, { status: 429 });
  }

  try {
    const resultado = await autenticar(criarUsuarioRepository(), email, senha);
    if (!resultado) {
      registrarFalhaLogin(chave);
      return NextResponse.json({ message: CREDENCIAIS_INVALIDAS }, { status: 401 });
    }

    limparFalhasLogin(chave);
    const response = NextResponse.json({ usuario: resultado.usuario });
    const comSessao = await gravarSessao(response, sessionFromLogin(resultado.usuario, resultado));
    if (!comSessao) {
      return NextResponse.json({ message: 'Sessão não configurada' }, { status: 500 });
    }
    return comSessao;
  } catch {
    return NextResponse.json({ message: 'Não foi possível autenticar' }, { status: 503 });
  }
}
