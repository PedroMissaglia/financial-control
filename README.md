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

## O que mudou

Antes, a tela conhecia a URL do Nest e o token ficava no browser. Agora a página só enxerga o próprio host. O Next é o BFF: lê a sessão e chama a API no servidor. Os microfrontends, montados no host, usam `/api` na mesma origem.

A separação é Clean Architecture. A dependência aponta para dentro: a tela chama um caso de uso, o caso de uso chama um contrato, e só a infraestrutura fala HTTP. Cada função faz uma coisa. A regra de saldo não espalha `if` pela tela. O erro de negócio é um tipo, não uma `Response`. Dá para trocar o JSON do Nest sem mexer no saldo, e dá para ler a regra sem subir servidor.

### Domínio

`src/domain` não importa `fetch`, Next nem Nest. Em `transacao.ts`, depósito soma e o resto subtrai. `estrategiaDe` escolhe a função. Em `repositories.ts`, `TransacaoRepository` declara listar, buscar, criar, atualizar e apagar. O domínio diz o que precisa e não sabe se por baixo é Nest ou teste.

### Casos de uso

`src/application` recebe o repositório por parâmetro. `salvarTransacao` valida o lançamento e grava o `usuarioId` da sessão, não o do formulário. Registro inexistente vira não encontrado. Dono diferente vira acesso negado. Listar, obter e excluir seguem a mesma regra. `errors.ts` tem esses erros. A rota HTTP só traduz em status.

### Infraestrutura

`src/infrastructure` é a borda. O adapter traduz o JSON do Nest para a entidade. O client manda o Bearer e desiste em 8 segundos. Os repositórios implementam o contrato do domínio. O cookie `fincontrol_session` guarda o usuário público, o access token, o refresh token e a expiração. O valor é AES-256-GCM com HMAC-SHA-256, a partir de `SESSION_SECRET` (mínimo 32 caracteres). Sem essa chave, o login responde 500.

```
src/domain            regra e contratos
src/application       casos de uso
src/infrastructure    Nest, adapter e cookie
src/app/api           BFF
src/proxy.ts          cookie obrigatório e refresh do token
```

`mf-transacoes` é a listagem em Angular. `mf-dashboard` é o dashboard em React.

## Estado

O Redux guarda quem está logado, sem o token, e o layout do dashboard. A busca fica na tela: o texto aparece na hora, e o termo que vale espera 300 ms, ignora repetição e cancela a busca anterior (`Subject`, `debounceTime`, `switchMap`, `useReducer`).

## Segurança

O cookie é HttpOnly e SameSite Lax. Em produção também é Secure. `document.cookie` não mostra o token. Se alguém alterar um caractere, o HMAC falha e a sessão não abre. O `proxy.ts` renova o access token perto do vencimento. Logout apaga o cookie. Sem sessão, a página volta para `/login` e `/api` responde 401.

O id sai da sessão, não da query. Ver transação de outro dono responde 404. Alterar ou apagar a de outro dono responde 403. Senha errada responde sempre "E-mail ou senha inválidos". Cinco falhas no mesmo IP e e-mail esperam 15 segundos (429). Nest fora do ar é 503 e não conta como senha errada. O hash continua só no Nest.

`/api/nest` serve o que não é transação nem login, como o perfil, e bloqueia `transacoes`, `auth` e `usuarios`. O perfil só abre para o id da sessão. O cache da lista usa a tag `transacoes:` mais esse id. Criar, editar ou apagar invalida só a lista daquela pessoa.

## Vercel

São três projetos no mesmo repositório. O Nest não entra neste repo: `API_URL` precisa ser um HTTPS público.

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

Sem barra no final. O browser não recebe `API_URL` nem `SESSION_SECRET`.

## Licença

Projeto acadêmico — POSTECH Tech Challenge Fase 4.
