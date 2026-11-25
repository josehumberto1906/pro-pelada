# Pro-Pelada (Gestão 4ssss)

Aplicativo web para organizar a pelada da semana: cadastro de jogadores, sorteio de times com fila de espera e rotação (quem perde sai), controle financeiro e artilharia.

<!-- PREENCHER (Etapa 1): problema, público-alvo e proposta de valor em 3 a 5 linhas. -->

## Stack

| Camada | Tecnologia |
|---|---|
| Front-end | HTML, CSS e JavaScript do navegador, com Navigo (rotas SPA), axios, SweetAlert2 e canvas-confetti |
| API | Node.js + Express |
| Banco de dados | PostgreSQL 15, acessado pelo Prisma 5 |
| Execução | Docker Compose (3 serviços) + nginx servindo o front e repassando `/api/` para a API |

## Como executar

Pré-requisitos: Docker Desktop (ou Docker Engine com Compose).

```bash
git clone https://github.com/josehumberto1906/pro-pelada
cd pro-pelada

# 1. Crie o arquivo de configuração e troque a senha
cp .env.example .env          # Windows (PowerShell): Copy-Item .env.example .env

# 2. Suba tudo (as tabelas são criadas automaticamente ao iniciar a API)
docker compose up -d --build
```

Acesse:

- Aplicação: http://localhost:8080
- Verificação da API: http://localhost:8080/api/health (deve responder `{"status":"ok"}`)

Para parar: `docker compose down`. Para apagar também os dados do banco: `docker compose down -v`.

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `POSTGRES_USER` | Usuário do banco |
| `POSTGRES_PASSWORD` | Senha do banco |
| `POSTGRES_DB` | Nome do banco |

O `DATABASE_URL` da API é montado pelo `compose.yaml` a partir dessas três variáveis. O arquivo `.env` não é versionado; use `.env.example` como modelo.

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica a API e a conexão com o banco |
| GET | `/api/jogadores` | Lista jogadores |
| POST | `/api/jogadores` | Cria jogador (`nome`, `posicao`) |
| DELETE | `/api/jogadores/:id` | Remove jogador |
| GET / POST | `/api/partidas` | Lista / cria partidas |
| GET / POST | `/api/pagamentos` | Lista / registra pagamentos |
| POST | `/api/estatisticas` | Registra desempenho de um jogador numa partida |
| GET | `/api/artilharia` | Top 10 de gols e assistências |

Erros seguem o formato `{ "erro": "mensagem" }`, com status 400 (dados inválidos), 404 (não encontrado) ou 500.

## Estrutura

```
pro-pelada/
├─ backend/            # API Express + Prisma (Dockerfile, prisma/schema.prisma, server.js)
├─ frontend/           # index.html, style.css, app.js
├─ nginx.conf          # serve o front e faz proxy de /api/ para a API
├─ compose.yaml
├─ .env.example
└─ README.md
```

## Decisões técnicas

- **Front sem framework (Etapa 2):** o DOM, os eventos e o HTTP ficam visíveis. A navegação usa Navigo, e o estado do sorteio fica em um único objeto, salvo no `localStorage` para sobreviver a um F5.
- **nginx como porta única:** o front chama caminhos relativos (`/api/...`), então não é preciso CORS e só a porta 8080 é publicada.
- **PostgreSQL com volume Docker:** os dados sobrevivem a reinícios dos contêineres.
- **Prisma:** o schema define as quatro tabelas (jogadores, partidas, pagamentos, estatísticas), com exclusão em cascata a partir do jogador e da partida.
- **Validação no servidor:** nome e posição de jogador, números em pagamentos e partidas; erros do banco são traduzidos para 400 ou 404.
- **Texto do usuário escapado** antes de entrar no HTML, para evitar injeção de código pela tela.

## Limitações conhecidas

- Sem autenticação: qualquer pessoa com acesso à aplicação altera os dados.
- Sem testes automatizados ainda.
- As tabelas são criadas com `prisma db push`, e não por migrações versionadas.

<!-- PREENCHER nas próximas etapas: pesquisa de bibliotecas e frameworks, protótipo (link do Figma), plano de negócios. -->
