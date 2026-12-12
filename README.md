# Pro-Pelada (Gestão 4ssss)

Aplicativo web para organizar a pelada da semana: cadastro de jogadores, sorteio de times com fila de espera e rotação (quem perde sai), controle financeiro e artilharia.

## Problema e proposta de valor

- **Problema:** o controle de pagamentos pelo WhatsApp é caótico, a divisão de times gera discussão por desequilíbrio e não existe histórico de estatísticas.
- **Público-alvo:** organizadores e jogadores de peladas semanais, e administradores de ligas amadoras.
- **Proposta de valor:** centralizar confirmação de presença, rateio financeiro e estatísticas de jogo em uma única plataforma.
- **Diferencial planejado:** sorteio de times nivelados pelas notas dos jogadores e súmula ao vivo.

## Stack

| Camada | Tecnologia |
|---|---|
| Front-end (Etapa 3) | Vue 3 + Vite + Vue Router, com `fetch` nativo; testes com Vitest (`frontend-vue/`) |
| Front-end anterior (Etapa 2) | HTML, CSS e JavaScript do navegador, com Navigo, axios e SweetAlert2 (`frontend/`, mantido para comparação) |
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

- Aplicação (front em Vue): http://localhost:8080
- Front anterior, para comparação: `docker compose --profile legado up -d frontend_legado` e http://localhost:8081
- Verificação da API: http://localhost:8080/api/health (deve responder `{"status":"ok"}`)

Para parar: `docker compose down`. Para apagar também os dados do banco: `docker compose down -v`.

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `POSTGRES_USER` | Usuário do banco |
| `POSTGRES_PASSWORD` | Senha do banco |
| `POSTGRES_DB` | Nome do banco |
| `JWT_SECRET` | Chave que assina o login (texto longo e aleatório, mínimo de 16 caracteres) |

O `DATABASE_URL` da API é montado pelo `compose.yaml` a partir dessas três variáveis. O arquivo `.env` não é versionado; use `.env.example` como modelo.

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica a API e a conexão com o banco (pública) |
| POST | `/api/auth/cadastro` | Cria usuário (`nome`, `email`, `senha`) e devolve o token (pública) |
| POST | `/api/auth/login` | Autentica (`email`, `senha`) e devolve o token (pública) |
| GET | `/api/auth/me` | Dados do usuário logado |

Todas as rotas abaixo exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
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
├─ frontend-vue/       # front atual em Vue 3 (Etapa 3), com Dockerfile próprio
├─ frontend/           # front anterior em JavaScript puro (Etapa 2), só para comparação
├─ nginx.conf          # serve o front e faz proxy de /api/ para a API
├─ compose.yaml
├─ .env.example
└─ README.md
```

## Decisões técnicas

- **Front em Vue 3 (Etapa 3):** a API não mudou; só a interface foi refeita, com componentes reutilizáveis, rotas navegáveis, formulários com validação, estados de carregamento, erro e vazio, layout responsivo e navegação por teclado. Detalhes e comparação com o front anterior em `frontend-vue/README.md`.
- **Front sem framework (Etapa 2):** o DOM, os eventos e o HTTP ficam visíveis. A navegação usa Navigo, e o estado do sorteio fica em um único objeto, salvo no `localStorage` para sobreviver a um F5.
- **nginx como porta única:** o front chama caminhos relativos (`/api/...`), então não é preciso CORS e só a porta 8080 é publicada.
- **PostgreSQL com volume Docker:** os dados sobrevivem a reinícios dos contêineres.
- **Prisma:** o schema define as quatro tabelas (jogadores, partidas, pagamentos, estatísticas), com exclusão em cascata a partir do jogador e da partida.
- **Validação no servidor:** nome e posição de jogador, números em pagamentos e partidas; erros do banco são traduzidos para 400 ou 404.
- **Texto do usuário escapado** antes de entrar no HTML, para evitar injeção de código pela tela.

## Limitações conhecidas

- Autenticação básica: o cadastro é aberto (qualquer pessoa que alcance a aplicação pode criar uma conta) e não há perfis de acesso nem limite de tentativas de login; isso fica para a Etapa 4.
- Login com Google e recuperação de senha ainda não existem (os botões avisam "Em breve").
- Sem testes automatizados ainda.
- As tabelas são criadas com `prisma db push`, e não por migrações versionadas.

## Escopo do MVP × documentação da Etapa 1

| Funcionalidade (prioridade MoSCoW da Etapa 1) | Situação |
|---|---|
| Lista de jogadores e partidas (Deve) | Implementado |
| Presença por dia: marcar quem joga hoje, sem apagar nem recadastrar (extra) | Implementado |
| Sorteio de times com fila de espera e rotação, tamanho do time configurável (extra) | Implementado, com sorteio aleatório |
| Financeiro: partidas e pagamentos (rateio) | Implementado |
| Artilharia (ranking de gols e assistências) | Implementado, mas sem tela para registrar gols |
| Placar da partida (Deve) | Pendente |
| Login (Deve) | Implementado com e-mail e senha (cadastro, login e sessão por JWT); login com Google e recuperação de senha pendentes |
| Sorteio por notas dos jogadores (Deveria) | Implementado como nível de 1 a 5 estrelas: o sorteio escolhe quem joga e, entre eles, forma times de força parecida |
| Súmula com autor dos gols (Deveria) | Parcial: a rota `/api/estatisticas` existe, falta a tela |
| Integração Pix automática (Poderia) | Fora do escopo do MVP |

## Documentação da Etapa 1

- Protótipo navegável (Figma): (https://www.figma.com/proto/tH9yOqHFS1knedYJpQbJMi/Sem-t%C3%ADtulo?node-id=2-2&t=I9PzAuFKQJmPvgnr-1)
- Pesquisa tecnológica, identidade visual, Lean Canvas e funcionalidades: documento "Pró-Pelada: Documentação Completa do Projeto", entregue na Etapa 1.

## Arquitetura e segurança (Etapa 4)

A API é organizada em vertical slices (`backend/src/features/`, um por caso de uso). Detalhes e diagrama em [`docs/arquitetura.md`](docs/arquitetura.md). As ameaças consideradas, os controles aplicados, como verificá-los e os riscos que continuam estão em [`docs/seguranca.md`](docs/seguranca.md).

Testes: `docker compose exec api npm test` (API, 61 testes) e `npm test` em `frontend-vue/` (18 testes).
