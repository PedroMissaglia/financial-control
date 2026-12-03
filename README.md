# Fin Control

App de controle financeiro do Tech Challenge da POSTECH. Nesta fase o browser para de falar direto com o Nest. Tudo passa pelo Next, em `/api`, e a API fica só no servidor.

O host é Next.js. A lista de transações é um microfrontend Angular. O dashboard (gráficos e o editor de layout) é outro, em React. Os dois sobem junto com o host. A API é outro repositório e sobe separado, na porta 3001.

- [financial-control-api](https://github.com/PedroMissaglia/financial-control-api)
- [financial-control-storybook](https://github.com/PedroMissaglia/financial-control-storybook)

## Como rodar

Node 20.19+ ou 22.12+, e npm 10+.

```bash
npm install
npm --prefix mf-transacoes install
npm --prefix mf-dashboard install
npm run dev
```

Isso abre o Next na 3000, o Angular na 4200 e o dashboard na 4300. O Nest não entra nesse comando. Com a API no ar, abre [http://localhost:3000](http://localhost:3000).

Para entrar: `pedro.missaglia@gmail.com` / `123456`.

Se for mudar porta ou URL, copia `.env.example` para `.env.local`. O que o host usa:

- `API_URL` — endereço do Nest, só no servidor. Padrão `http://127.0.0.1:3001`.
- `SESSION_SECRET` — chave da sessão, no mínimo 32 caracteres. Não vai para o browser.
- `NEXT_PUBLIC_MF_TRANSACOES_URL` e `NEXT_PUBLIC_MF_DASHBOARD_URL` — onde os remotes estão. No dev, 4200 e 4300.

## Docker

`docker compose up --build` sobe só o front. O Nest continua na máquina, na 3001. Sem `SESSION_SECRET` o login no container responde 500.

- App: [http://localhost:3000](http://localhost:3000)
- Transações: [http://localhost:4200](http://localhost:4200)
- Dashboard: [http://localhost:4300](http://localhost:4300)

## O que tem no repo

O Next fica em `src/`. Páginas em `src/app`, a casca em `src/components`. A regra de negócio está em `src/domain` e `src/application`. A chamada HTTP e o cookie ficam em `src/infrastructure`, então o domínio não importa `fetch`.

O Redux guarda o usuário logado e o layout do dashboard. A busca da lista é local: um `useReducer` e um stream RxJS, com debounce. Depósito soma. Transferência, saque e pagamento subtraem. Listar, editar e apagar usam o usuário da sessão, não um id vindo do cliente.

A sessão vai no cookie `fincontrol_session`, HttpOnly, cifrado no servidor. O JavaScript da página não lê o token. Os remotes, montados no host, chamam `/api` na mesma origem.

`mf-transacoes` é o remote Angular da listagem. `mf-dashboard` é o remote dos gráficos e do editor. `shared/` tem o tema e o contrato entre o host e o dashboard.

## Vercel

São três projetos no mesmo repositório. O Nest não entra na Vercel: `API_URL` precisa ser um HTTPS público.

Publica os dois microfrontends antes do host. A URL deles entra no build do Next. Se mudar `NEXT_PUBLIC_*` depois, faz Redeploy.

1. `mf-transacoes` — root `mf-transacoes`, framework Other. O `vercel.json` de lá já define o build e o CORS. Confere se `remoteEntry.json` abre.
2. `mf-dashboard` — root `mf-dashboard`, output `dist`. Mesma checagem no `remoteEntry.json`.
3. Host — root `.`, framework Next.js, com:

```
API_URL=https://sua-api
SESSION_SECRET=uma-chave-com-pelo-menos-32-caracteres
NEXT_PUBLIC_MF_TRANSACOES_URL=https://mf-transacoes-xxx.vercel.app
NEXT_PUBLIC_MF_DASHBOARD_URL=https://mf-dashboard-xxx.vercel.app
```

Sem barra no final. O browser não recebe `API_URL`.

## Licença

Projeto acadêmico — POSTECH Tech Challenge Fase 4.
