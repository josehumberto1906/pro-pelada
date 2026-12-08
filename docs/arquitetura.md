# Arquitetura do Pro-Pelada

## Visão geral

```mermaid
flowchart LR
    U[Navegador] -->|HTTP| N["nginx<br/>front Vue 3 + proxy /api"]
    N -->|"/api/*"| A["API Express<br/>(src/app.js)"]
    A --> B[("PostgreSQL<br/>via Prisma")]
```

Três contêineres no `compose.yaml`: `db` (PostgreSQL), `api` (Node + Express + Prisma) e `propelada_frontend` (nginx servindo o front em Vue e repassando `/api/`). Só a porta 8080 do front é publicada; a API e o banco não ficam expostos diretamente (o banco fica preso em `127.0.0.1`).

## Caminho de uma requisição na API

Exemplo: o front pede `PATCH /api/jogadores/7` com `{ "nota": 5 }`.

1. **nginx** repassa para a API, enviando o IP real do cliente (`X-Forwarded-For`).
2. **`identificarRequisicao`** cria um ID único (cabeçalho `X-Request-Id`).
3. **`registrarAcessos`** prepara a linha de log da requisição (sem corpo, sem query, sem token).
4. **`helmet`** aplica cabeçalhos de segurança.
5. **`express.json`** lê o corpo, com limite de 10 kb.
6. **Limite geral** (300 requisições por 15 minutos por IP).
7. **`exigirLogin`** confere o token JWT (HS256, não vencido). Sem token válido, responde 401.
8. **Slice `atualizar-jogador`:** `validar` confere `id` e corpo com o schema Zod (400 se algo estiver errado), e o `handler` chama o Prisma.
9. **Tratador central de erros** transforma qualquer falha em uma resposta segura (sem pilha, sem detalhes do banco) e registra o detalhe no log.

## Organização em vertical slices

Cada caso de uso reúne tudo o que muda junto na mesma pasta, em vez de espalhar por pastas `controllers/`, `services/` e `repositories/`.

```
backend/
├─ server.js                    # liga banco e servidor, timeouts, desligamento limpo
└─ src/
   ├─ app.js                    # monta a aplicação (ordem dos middlewares e das rotas)
   ├─ config.js                 # lê e valida as variáveis de ambiente
   ├─ features/                 # um slice por caso de uso
   │  ├─ entrar/                #   route.js · schema.js · handler.js · handler.test.js
   │  ├─ criar-jogador/
   │  └─ ...
   └─ shared/                   # só o que é realmente transversal
      ├─ auth.js · erros.js · validar.js · limites.js
      ├─ logger.js · middlewares.js · dominio.js
      └─ testes.js              # API com banco falso para os testes
```

Cada slice tem:

- `route.js`: define o método e o caminho, liga a validação ao handler;
- `schema.js`: o que pode entrar (Zod);
- `handler.js`: a regra do caso de uso, que recebe as dependências (`prisma`, `config`, `auth`) por parâmetro e por isso é fácil de testar sem banco.

| Slice | Rota | Acesso |
|---|---|---|
| `health` | `GET /health`, `GET /api/health` | público |
| `cadastrar-usuario` | `POST /api/auth/cadastro` | público (pode ser fechado por configuração) |
| `entrar` | `POST /api/auth/login` | público, com limite de tentativas |
| `ver-perfil` | `GET /api/auth/me` | login |
| `listar-jogadores` | `GET /api/jogadores` | login |
| `criar-jogador` | `POST /api/jogadores` | login |
| `atualizar-jogador` | `PATCH /api/jogadores/:id` (presença e/ou nota) | login |
| `atualizar-presenca-todos` | `PATCH /api/jogadores` | login |
| `remover-jogador` | `DELETE /api/jogadores/:id` | login |
| `listar-partidas` | `GET /api/partidas` | login |
| `criar-partida` | `POST /api/partidas` | login |
| `listar-pagamentos` | `GET /api/pagamentos` | login |
| `registrar-pagamento` | `POST /api/pagamentos` | login |
| `registrar-estatistica` | `POST /api/estatisticas` | login |
| `ver-artilharia` | `GET /api/artilharia` | login |

## Decisões

- **`criarApp({ config, prisma, logger })` recebe tudo por parâmetro:** os testes sobem a API inteira com um banco falso, sem PostgreSQL e sem rede.
- **`shared/` guarda só o que é transversal:** autenticação, erros, validação, limites e logs. Regra de negócio fica no slice.
- **Os endpoints não mudaram:** o front em Vue e o front antigo continuam funcionando sem alteração. As novidades de contrato são opcionais (`?limite=&pagina=` nas listas) ou novos códigos de erro (400 com `detalhes`, 403, 413, 429).

## Testes

`npm test` (dentro de `backend/`, ou `docker compose exec api npm test`) roda 61 testes com o executor nativo do Node (`node --test`):

- `src/seguranca.test.js`: a API inteira (acesso indevido, cadastro e login, limites, validação, erros e cabeçalhos);
- `src/config.test.js`: a validação das variáveis de ambiente;
- `src/features/*/handler.test.js`: regras dos slices `entrar`, `cadastrar-usuario` e `atualizar-jogador`.

No front, `npm test` em `frontend-vue/` roda os outros 18 (lógica do sorteio e renderização dos componentes).
