# Pro-Pelada — front em Vue 3 (Etapa 3)

Interface refeita em **Vue 3** (Composition API, `<script setup>`), **Vue Router** e **Vite**. A API Express não mudou: o front continua falando com os mesmos endpoints (`/api/...`).

## Como executar

**Com Docker (o jeito normal)**, na raiz do projeto:

```bash
docker compose up -d --build
```

Abra http://localhost:8080. O Dockerfile deste front tem dois estágios: o primeiro roda `npm run build` (Vite gera os arquivos em `dist/`) e o segundo copia o resultado para um nginx, que também repassa `/api/` para a API.

**Em desenvolvimento, sem Docker** (precisa de Node 20+ e da API rodando em `localhost:3000`):

```bash
cd frontend-vue
npm install
npm run dev      # http://localhost:5173, com proxy de /api para a API
npm test         # testes automáticos (Vitest)
npm run build    # gera dist/
```

## Configuração por ambiente

| Variável | Padrão | Para que serve |
|---|---|---|
| `VITE_API_URL` | `/api` | Endereço base da API. Em produção o nginx repassa `/api`; em outro ambiente basta mudar este valor (veja `.env.example`). |

## Estrutura

```
frontend-vue/
├─ src/
│  ├─ main.js              # inicia o app e trata sessão expirada
│  ├─ App.vue              # raiz: rota atual + avisos + diálogo de confirmação
│  ├─ router.js            # rotas, proteção por login e título da página
│  ├─ api.js               # cliente da API (fetch nativo, token, erros)
│  ├─ auth.js              # login, cadastro e sair
│  ├─ stores/sorteio.js    # estado do sorteio da noite (salvo no navegador)
│  ├─ lib/
│  │  ├─ sorteio.js        # lógica pura: sorteio, estrelas, rotação da fila
│  │  ├─ formatar.js       # moeda e data em pt-BR
│  │  └─ sorteio.test.js   # testes da lógica
│  ├─ composables/         # useToast (avisos) e useConfirm (confirmação)
│  ├─ components/          # peças reutilizáveis (veja abaixo)
│  ├─ layouts/AppLayout.vue
│  ├─ views/               # uma tela por rota
│  └─ style.css
├─ Dockerfile · nginx.conf · .dockerignore · .env.example
```

**Componentes reutilizáveis:** `StarRating` (estrelas), `StateMessage` (carregando, erro com "tentar de novo" e vazio), `PlayerForm`, `PlayersTable`, `TeamCard`, `ToastHost` (avisos) e `ConfirmDialog` (confirmação com o `<dialog>` nativo).

## O que a Etapa 3 pede e onde está

| Requisito | Onde |
|---|---|
| Componentes reutilizáveis | `src/components/`; `StateMessage` e `StarRating` são usados em várias telas |
| Roteamento com URLs navegáveis | `src/router.js` (`/login`, `/`, `/matches`, `/financial`, `/stats`). O nginx devolve `index.html` para qualquer rota, então F5 em uma rota válida não dá erro |
| Formulários e validação | `PlayerForm`, `LoginView`, `FinanceiroView`, `EstatisticasView`: validam no navegador, mostram a mensagem no campo (`aria-invalid` + `aria-describedby`) e a API valida de novo |
| Consumo da API Express | `src/api.js` |
| Carregamento, sucesso e erro | `StateMessage` (carregando, erro, vazio), avisos de sucesso e erro (`useToast`) e botões que ficam desabilitados enquanto enviam |
| Configuração por ambiente | `VITE_API_URL` |
| Layout responsivo | `src/style.css`: grade que se ajusta, tabelas com rolagem lateral e menu que vira barra no topo abaixo de 800 px |
| Navegação por teclado | Link "Pular para o conteúdo", foco visível (`:focus-visible`), foco levado ao conteúdo ao trocar de tela, `<dialog>` nativo que prende o foco e fecha com Esc, rótulos em todos os campos e botões |

## Comparação com o front anterior (`frontend/`)

Os números abaixo foram medidos neste repositório. Eles **não são uma comparação justa de tamanho**, porque o front novo faz mais coisas (tela de registro de desempenho, resumo da Visão Geral, acessibilidade e testes).

| Critério | JavaScript puro (Etapa 2) | Vue 3 (Etapa 3) |
|---|---|---|
| Organização do código | 1 arquivo de 703 linhas com telas, API, sessão e sorteio juntos | 27 arquivos em `src/`, cerca de 1,3 mil linhas de JS e Vue, cada um com uma responsabilidade |
| Atualização da tela | O HTML é montado em strings e é preciso chamar `carregarPlantel()` ou `renderTimes()` de novo a cada mudança | A tela reage sozinha aos dados (`ref`/`reactive`); marcar presença ou dar estrelas atualiza o item na hora |
| Gerenciamento de estado | Um objeto global `ESTADO_PELADA` e funções soltas | `stores/sorteio.js` reativo, com a lógica pura separada em `lib/sorteio.js` |
| Segurança contra injeção de HTML | Cada texto precisa passar por `esc()` antes de entrar no `innerHTML` (e basta esquecer uma vez) | As chaves `{{ }}` escapam o texto por padrão |
| Testabilidade | Sem testes automáticos; a lógica fica misturada com a manipulação da tela | 18 testes (11 da lógica do sorteio e 7 de renderização dos componentes), rodando em cerca de 1 segundo |
| Build e entrega | Nenhum: o navegador lê os arquivos como estão | `npm run build` (cerca de 2 segundos); gera cerca de 150 KB em `dist/` (o pacote principal tem cerca de 41 KB compactado) e divide cada tela em um arquivo carregado só quando é aberta |
| Experiência de desenvolvimento | Recarregar a página à mão, sem verificação de erros | `npm run dev` com recarga instantânea e mensagens de erro do compilador |
| Acessibilidade | Parcial | Rótulos, foco visível, link de pular, diálogo nativo e `aria-live` nos avisos |
| Custo | Nenhum para começar | Precisa de Node e de um passo de build; a equipe precisa aprender componentes, reatividade e roteador |

**Conclusão para este aplicativo:** o ganho principal foi a manutenção. Com várias telas, formulários e estado compartilhado (presença, estrelas e o sorteio), reatividade e componentes evitam a repetição de "buscar dados e redesenhar tudo", e a lógica do sorteio pôde ser isolada e testada. Para um aplicativo de uma só tela, o JavaScript puro continuaria suficiente.

## Limitações conhecidas

- O token de login fica no `localStorage` (o Vue escapa o texto exibido, o que reduz o risco de XSS). Cookies `httpOnly` ficam para a Etapa 4.
- Login com Google e recuperação de senha ainda não existem (os botões avisam "Em breve").
- Não há teste de ponta a ponta no navegador; os testes cobrem a lógica e a renderização dos componentes.
