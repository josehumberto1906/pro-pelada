# Publicação em cloud (Render)

## Por que a Render

Foi a opção que cobre as três peças do projeto (site estático, API em Docker e PostgreSQL gerenciado) com HTTPS automático, sem exigir cartão de crédito (conforme o material da própria Render, consultado em dezembro de 2026). Limites do plano gratuito que importam aqui:

| Limite | Efeito neste projeto | Como lidar |
|---|---|---|
| A API gratuita "dorme" após 15 minutos sem acesso e leva cerca de 1 minuto para acordar | A primeira requisição depois de uma pausa demora | Antes de uma demonstração, abra `https://<api>.onrender.com/health` uns 5 minutos antes |
| O PostgreSQL gratuito expira 30 dias depois de criado (segundo a documentação oficial; alguns artigos falam em 90) | Os dados somem se o banco não for recriado ou promovido a plano pago | Fazer backup (`pg_dump`) antes da apresentação e ter dados de demonstração prontos |
| Sistema de arquivos efêmero | Nada pode ser gravado em disco | O projeto só grava no banco |
| 750 horas gratuitas por mês | Suficiente para um serviço | Não manter serviços extras ligados |

Valores e limites mudam: confira em https://render.com/docs/free antes de publicar.

## Arquitetura publicada

```mermaid
flowchart LR
    U[Navegador] -->|HTTPS| S["Render Static Site<br/>front Vue 3"]
    S -->|"rewrite /api/* (mesma origem)"| A["Render Web Service<br/>API em Docker"]
    A -->|rede interna| B[("Render PostgreSQL")]
    G[GitHub] -->|"push / tag"| S
    G -->|"push / tag"| A
    G -->|"tag v*: CI"| R[("ghcr.io<br/>imagem da API")]
```

- O navegador só fala com o endereço do site. O site repassa `/api/*` para a API (regra de reescrita), então o front e a API ficam na **mesma origem** e não há CORS.
- A API fala com o banco pelo endereço **interno** da Render.
- O HTTPS é gerenciado pela plataforma (certificado automático).

## Passo a passo (painel da Render)

1. **Conta:** crie uma conta em render.com entrando com o GitHub.
2. **Banco:** *New → PostgreSQL*. Nome `propelada-db`, plano **Free**. Anote a região e copie a **Internal Database URL**.
3. **API:** *New → Web Service*, escolha o repositório.
   - Runtime: **Docker**; Root Directory: `backend`; plano **Free**; mesma região do banco.
   - Health Check Path: `/health`.
   - Variáveis de ambiente (as senhas e chaves ficam só aqui, nunca no Git):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | a *Internal Database URL* do passo 2 |
| `JWT_SECRET` | texto longo e aleatório, com 32 caracteres ou mais |
| `CADASTRO_ABERTO` | `true` (só até criar a sua conta) |
| `TRUST_PROXY` | `1` |

   Ao subir, a API cria as tabelas sozinha (`prisma db push` no comando de início).
4. **Confira a API:** abra `https://<nome-da-api>.onrender.com/health`. Deve aparecer `{"status":"ok"}`. A primeira vez pode demorar.
5. **Front:** *New → Static Site*, mesmo repositório.
   - Root Directory: `frontend-vue`; Build Command: `npm install && npm run build`; Publish Directory: `dist`.
   - Em *Redirects/Rewrites*, crie, **nesta ordem**: `/api/*` → `https://<nome-da-api>.onrender.com/api/:splat` (tipo **Rewrite**), e depois `/*` → `/index.html` (tipo **Rewrite**).
   - Em *Headers*, acrescente os cabeçalhos de segurança listados em `render.yaml` (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options` e `Referrer-Policy`).
6. **Crie a sua conta** no site publicado. Depois, na API, troque `CADASTRO_ABERTO` para `false` (isso reinicia o serviço) e confirme que o cadastro responde "fechado".
7. **Marque a versão:** `git tag v0.4-etapa4` e `git push origin v0.4-etapa4`. A tag aciona o pipeline (`.github/workflows/ci.yml`), que roda os testes e publica a imagem em `ghcr.io/<usuario>/pro-pelada-api:<tag>`.

O arquivo `render.yaml` na raiz descreve o mesmo conjunto como infraestrutura em código (Blueprint), como alternativa aos passos 2, 3 e 5. Confira o endereço da API nele antes de usar.

## Pipeline: testar, construir, publicar, executar, observar

| Etapa | Como é feito |
|---|---|
| Testar | GitHub Actions roda `npm test` na API e no front, e o build do front, a cada push |
| Construir | O Dockerfile do backend gera a imagem; a Render a constrói a cada deploy |
| Publicar | Em tags `v*`, o pipeline envia a imagem versionada ao `ghcr.io` |
| Executar | A Render executa a API (Docker) e serve o front estático |
| Observar | Health check `/health`, logs em JSON no painel (aba *Logs*) e `X-Request-Id` em cada resposta |

## Persistência

Todos os dados ficam no PostgreSQL gerenciado; a API não grava nada em disco. Para guardar uma cópia (feita com a *External Database URL*, que a Render mostra no painel do banco):

```bash
pg_dump "<EXTERNAL_DATABASE_URL>" > backup.sql
```

Como o banco gratuito expira, faça essa cópia antes da apresentação e tenha à mão um roteiro para recadastrar os dados de demonstração (jogadores, presenças, estrelas, uma partida e um pagamento).

## Logs

No painel da API, a aba *Logs* mostra uma linha JSON por evento. Para investigar um erro, pegue o `X-Request-Id` da resposta (aba *Rede* do navegador) e procure por ele nos logs. Senhas, tokens, corpos de requisição e query strings não são registrados.

## Rollback e nova publicação

- **Voltar a uma versão anterior:** no painel da API, abra *Events* (ou *Deploys*) e use *Rollback* na publicação anterior que funcionava (ou *Manual Deploy → Deploy a specific commit*). Faça o mesmo no site estático, se necessário.
- **Nova publicação:** `git push` na branch `main` publica automaticamente. Para voltar uma mudança no código: `git revert <commit>` e `git push`.
- **Variáveis:** mudar uma variável de ambiente reinicia a API e não exige novo build.
- **Marcos:** as tags (`v0.2-etapa2`, `v0.3-etapa3`, `v0.4-etapa4`) permitem reconstruir qualquer versão entregue.

## Pontos a verificar depois de publicar

- `https://<site>/` abre o login; F5 em `/matches` não dá erro.
- `curl -I https://<site>/` mostra os cabeçalhos de segurança, incluindo `strict-transport-security`.
- O limite de tentativas de login funciona (10 tentativas erradas devem devolver 429) e **não bloqueia usuários de outras redes**. Como o IP do cliente passa por mais de um intermediário na Render, confirme o valor de `TRUST_PROXY` (comece com `1`); se todos parecerem ter o mesmo IP, o limite vale para todos juntos. Registre o resultado como limitação conhecida, se for o caso.
- O console do navegador não mostra violações de CSP nem erros de CORS.
