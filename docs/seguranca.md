# Segurança: ameaças consideradas e controles aplicados

Cada linha diz o que foi protegido, como, onde está no código e **como se verifica**. Os testes citados rodam com `npm test` em `backend/`.

## Controles aplicados

| Ameaça (referência OWASP Top 10) | Controle | Onde | Como verificar |
|---|---|---|---|
| **Acesso sem login** (A01) | Todas as rotas de dados exigem token JWT; só `health`, cadastro e login são públicas | `src/app.js`, `shared/auth.js` | Testes "sem token responde 401" para as 12 rotas protegidas |
| **Token falso ou vencido** (A01, A02) | Algoritmo fixado em HS256 na geração e na verificação; tokens vencidos, de outro segredo ou `alg: none` são recusados; validade de 12 h | `shared/auth.js` | Testes "token assinado por outro segredo", "token vencido" e "alg none" |
| **Senha vazada no banco** (A02) | Senha guardada com bcrypt (custo 10); a resposta nunca devolve o hash | `features/cadastrar-usuario` | Teste "guarda só o hash da senha, nunca a senha" |
| **Segredo fraco ou ausente** (A02, A05) | `JWT_SECRET` obrigatório com no mínimo 32 caracteres; sem ele a API se recusa a iniciar. Nenhum segredo está no Git ou na imagem (`.env` ignorado; compose lê do ambiente) | `src/config.js`, `.gitignore`, `.dockerignore` | `src/config.test.js`; `git ls-files` não lista `.env` |
| **Força bruta no login** (A07) | No máximo 10 tentativas falhas por IP a cada 15 minutos (resposta 429); logins corretos não consomem o limite | `shared/limites.js` | Testes "responde 429" e "logins corretos não consomem o limite" |
| **Descobrir quais e-mails existem** (A07) | Mesma mensagem e mesmo tempo de resposta para e-mail inexistente e senha errada | `features/entrar/handler.js` | Teste "senha errada e e-mail inexistente dão a mesma resposta" |
| **Criação livre de contas** (A04) | Cadastro fechado por padrão; só abre com `CADASTRO_ABERTO=true` | `src/config.js` | Testes de cadastro aberto e fechado |
| **Dados malformados ou maliciosos** (A03) | Validação por schema (Zod) em todas as entradas: tipos, tamanhos, valores permitidos e campos desconhecidos recusados (`strict`) | `features/*/schema.js`, `shared/validar.js` | Testes de validação (posição inválida, nota fora de 1 a 5, valor negativo, campo extra...) |
| **Injeção de SQL** (A03) | Acesso ao banco só pelo Prisma (consultas parametrizadas); nenhuma consulta montada por texto | `features/*/handler.js` | Revisão do código: o único SQL manual é `SELECT 1` no health check |
| **Injeção de HTML (XSS)** (A03) | O front em Vue escapa todo texto exibido; CSP no nginx só permite scripts e estilos do próprio site | `frontend-vue/security-headers.conf` | Console do navegador sem violações de CSP |
| **Configuração insegura e vazamento de informação** (A05) | `helmet`; `X-Powered-By` desligado; `server_tokens off` no nginx; erros internos devolvem mensagem genérica (pilha e detalhes só vão para o log) | `src/app.js`, `shared/erros.js`, nginx | Testes "helmet aplica cabeçalhos...", "erro interno não vaza detalhes" e "health responde 503 sem detalhes" |
| **Abuso de consumo** | Corpo de no máximo 10 kb (413); limite geral de 300 requisições por 15 minutos; listas paginadas com teto de 500; timeouts de cabeçalho (16 s) e de requisição (15 s) | `src/app.js`, `shared/limites.js`, `server.js` | Testes "corpo grande demais responde 413", "o limite geral também existe" e "paginação fora dos limites" |
| **CORS** | Não habilitado: front e API ficam na mesma origem (o nginx repassa `/api`), então nenhuma outra origem consegue ler as respostas pelo navegador | `src/app.js` | Não há cabeçalho `Access-Control-Allow-Origin` nas respostas |
| **Logs que expõem dados** (A09) | Logs em JSON com ID da requisição; nunca registram senha, token, corpo ou query string | `shared/logger.js`, `shared/middlewares.js` | Testes "a senha nunca aparece nos logs" e "o log de acesso não registra a query string nem o token" |
| **Rastrear um erro** (A09) | `X-Request-Id` em toda resposta e em todo log da requisição | `shared/middlewares.js` | Teste "toda resposta traz X-Request-Id" |
| **Banco exposto** | Porta do PostgreSQL presa em `127.0.0.1`; porta da API não publicada | `compose.yaml` | `docker compose ps` |

## Riscos que continuam (limitações conhecidas)

- **Sem HTTPS ainda:** o tráfego local é HTTP. O HTTPS entra na publicação em cloud, junto com HSTS.
- **Token no `localStorage`:** se houver uma falha de XSS, o token pode ser lido. O escape do Vue e o CSP reduzem o risco; cookies `httpOnly` seriam uma evolução.
- **Sem revogação de token:** um token roubado vale até vencer (12 h). Não há troca por refresh token nem "sair de todos os aparelhos".
- **Sem perfis de acesso:** qualquer usuário logado pode alterar qualquer dado. Para uma pelada de um grupo isso basta; para vários grupos seria preciso separar os dados por dono.
- **Sem recuperação de senha** nem confirmação de e-mail.
- **O limite de tentativas é por IP**, e não por conta; um ataque distribuído por vários IPs não é contido.
- **Dependências:** `npm audit` não está automatizado.
- **Atrás de outro proxy (cloud):** o limite por IP depende de `TRUST_PROXY` com o número certo de proxies na frente da API. Com um balanceador da plataforma antes do nginx, use `TRUST_PROXY=2`.
