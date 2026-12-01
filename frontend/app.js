// ==========================================
// PRO-PELADA — FRONT-END (SPA com Navigo)
// Requer no index.html (antes deste arquivo): Navigo, axios, SweetAlert2 e confetti
// ==========================================

// ---------- CONFIGURAÇÃO ----------
const api = axios.create({ baseURL: '/api' }); // caminho relativo: o nginx repassa para a API

// ---------- SESSÃO (o token fica guardado no navegador) ----------
const CHAVE_TOKEN = 'pelada-token';
const getToken = () => { try { return localStorage.getItem(CHAVE_TOKEN); } catch (e) { return null; } };
const setToken = (t) => { try { localStorage.setItem(CHAVE_TOKEN, t); } catch (e) { /* sem storage */ } };
const limparToken = () => { try { localStorage.removeItem(CHAVE_TOKEN); } catch (e) { /* sem storage */ } };

// Toda chamada à API leva o token; se a API disser que a sessão expirou, volta ao login
api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && getToken()) sair();
  return Promise.reject(err);
});
const appContent = document.getElementById('app-content');
const router = new Navigo('/');

const POSICOES = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meio-Campo', 'Atacante'];

// Escapa texto vindo do usuário antes de colocar no HTML
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dinheiro = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const msgErro = (err, padrao) => err?.response?.data?.erro || padrao;

function setMenuAtivo(id) {
  document.querySelectorAll('.menu-item').forEach((el) => el.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
}

// ---------- MEMÓRIA DA PELADA (um único estado) ----------
const ESTADO_PELADA = {
  jogadoresPorTime: 6,
  goleiros: [],    // goleiros fixos: [0] = lado A, [1] = lado B
  emQuadra: [],    // [timeA, timeB], cada time é uma lista de jogadores
  filaEspera: []   // jogadores esperando, em ordem de chegada
};
const CHAVE_ESTADO = 'pelada-estado';

function salvarEstado() {
  try { localStorage.setItem(CHAVE_ESTADO, JSON.stringify(ESTADO_PELADA)); } catch (e) { /* sem storage, segue */ }
}
function carregarEstado() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_ESTADO));
    if (salvo) Object.assign(ESTADO_PELADA, salvo);
  } catch (e) { /* estado inválido, ignora */ }
}

// ---------- LÓGICA DO SORTEIO E DA ROTAÇÃO ----------
function separarElenco(elenco) {
  return {
    listaGoleiros: elenco.filter((j) => j.posicao === 'Goleiro'),
    listaLinha: elenco.filter((j) => j.posicao !== 'Goleiro')
  };
}

// Fisher-Yates
function embaralharLista(lista) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

// Fila com menos jogadores que um time: completa com perdedores sorteados
function rotacionarTimes(timePerdedor, filaDeEspera, tamanhoIdeal) {
  const carencia = tamanhoIdeal - filaDeEspera.length;
  const sorteados = embaralharLista(timePerdedor);
  return {
    novoTime: filaDeEspera.concat(sorteados.slice(0, carencia)),
    novaFila: sorteados.slice(carencia)
  };
}

// Estrelas clicáveis (1 a 5) de um jogador
const estrelasHtml = (j) => [1, 2, 3, 4, 5].map((n) =>
  `<button type="button" data-acao="nota" data-id="${j.id}" data-nota="${n}" aria-label="${n} estrela${n > 1 ? 's' : ''} para ${esc(j.nome)}" style="background:none; border:none; cursor:pointer; font-size:18px; padding:0 1px; color:${n <= (j.nota || 3) ? '#f5b301' : '#cbd5e1'};">★</button>`
).join('');

const mediaEstrelas = (time) =>
  time.length ? (time.reduce((s, j) => s + (j.nota || 3), 0) / time.length).toFixed(1) : '0.0';

// Divide os jogadores em dois times de força parecida: ordena por estrelas,
// forma duplas (os dois melhores, os dois seguintes...) e sorteia, em cada dupla,
// quem vai para o Time A e quem vai para o Time B.
function equilibrarPorEstrelas(jogadores) {
  const ordenados = embaralharLista(jogadores) // o embaralhamento desempata quem tem a mesma nota
    .sort((a, b) => (b.nota || 3) - (a.nota || 3));
  const A = [];
  const B = [];
  for (let i = 0; i < ordenados.length; i += 2) {
    const dupla = [ordenados[i], ordenados[i + 1]].filter(Boolean);
    if (Math.random() < 0.5) dupla.reverse();
    A.push(dupla[0]);
    if (dupla[1]) B.push(dupla[1]);
  }
  return [A, B];
}

async function sortearTimes() {
  try {
    const { data: elenco } = await api.get('/jogadores');
    const { listaGoleiros, listaLinha } = separarElenco(elenco.filter((j) => j.presente)); // só quem está presente hoje
    const T = parseInt(document.getElementById('tamanhoTime')?.value, 10);
    if (!Number.isInteger(T) || T < 1 || T > 11) {
      Swal.fire('Atenção', 'Informe quantos jogadores de linha cada time terá (de 1 a 11).', 'warning');
      return;
    }
    ESTADO_PELADA.jogadoresPorTime = T; // a rotação também usa este tamanho

    if (listaLinha.length < T * 2) {
      Swal.fire('Calma aí!', `Precisa de pelo menos ${T * 2} jogadores de linha presentes para fechar os dois times.`, 'warning');
      return;
    }

    const embaralhada = embaralharLista(listaLinha);
    // o sorteio decide quem joga e quem espera; entre quem joga, as estrelas equilibram os times
    ESTADO_PELADA.emQuadra = equilibrarPorEstrelas(embaralhada.slice(0, T * 2));
    ESTADO_PELADA.filaEspera = embaralhada.slice(T * 2); // todo o resto espera, na ordem
    ESTADO_PELADA.goleiros = listaGoleiros;

    salvarEstado();
    renderTimes();
    if (typeof confetti === 'function') confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    Swal.fire('Sorteio realizado!', 'Times formados. Quem sobrou está na fila de espera.', 'success');
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Não foi possível realizar o sorteio'), 'error');
  }
}

// Quem perde sai; entram os primeiros da fila. Perdedores vão para o fim da fila.
function registrarVitoria(idx) {
  const E = ESTADO_PELADA;
  const T = E.jogadoresPorTime;
  if (E.emQuadra.length < 2) return;

  if (E.filaEspera.length === 0) {
    Swal.fire('Sem fila', 'Ninguém está esperando: os mesmos times continuam em quadra.', 'info');
    return;
  }

  const perdedor = E.emQuadra[1 - idx];
  let novoTime, novaFila;
  if (E.filaEspera.length >= T) {
    novoTime = E.filaEspera.slice(0, T);
    novaFila = E.filaEspera.slice(T).concat(embaralharLista(perdedor));
  } else {
    ({ novoTime, novaFila } = rotacionarTimes(perdedor, E.filaEspera, T));
  }

  E.emQuadra[1 - idx] = novoTime;
  E.filaEspera = novaFila;
  salvarEstado();
  renderTimes();

  Swal.fire({
    title: `Time ${idx === 0 ? 'A' : 'B'} venceu!`,
    text: 'O time que perdeu saiu e a fila entrou em quadra.',
    icon: 'success',
    timer: 1800,
    showConfirmButton: false
  });
}

function limparTimes() {
  Object.assign(ESTADO_PELADA, { goleiros: [], emQuadra: [], filaEspera: [] });
  salvarEstado();
  renderTimes();
}

// ---------- TELA: VISÃO GERAL ----------
async function telaHome() {
  setMenuAtivo('menu-home');
  appContent.innerHTML = `
    <div class="header-title">
      <h1>Visão Geral</h1>
      <p style="color:#666; margin-top:5px;">Resumo da sua temporada.</p>
    </div>
    <div class="card"><h3>Resumo</h3><p id="resumo">Carregando...</p></div>`;
  try {
    const [jog, par] = await Promise.all([api.get('/jogadores'), api.get('/partidas')]);
    const el = document.getElementById('resumo');
    if (el) el.innerHTML = `<strong>${jog.data.length}</strong> jogadores cadastrados · <strong>${par.data.length}</strong> partidas registradas`;
  } catch (err) {
    const el = document.getElementById('resumo');
    if (el) el.textContent = 'Não foi possível carregar o resumo.';
  }
}

// ---------- TELA: SORTEIO DE TIMES ----------
function telaPartidas() {
  setMenuAtivo('menu-matches');
  appContent.innerHTML = `
    <div class="header-title">
      <h1>Sorteio de Times</h1>
      <p style="color:#666;">Gerencie os jogadores e faça o sorteio da noite.</p>
    </div>

    <div class="card">
      <h3>Adicionar Novo Jogador</h3>
      <form id="formJogador" class="form-group">
        <input type="text" name="nome" placeholder="Nome do Jogador" required>
        <select name="posicao" required>
          <option value="" disabled selected>Escolha a Posição...</option>
          ${POSICOES.map((p) => `<option value="${p}">${p}</option>`).join('')}
        </select>
        <button type="submit" class="btn-primary">Cadastrar</button>
      </form>
    </div>

    <div class="card">
      <div class="sorteio-header">
        <h3>Presentes hoje: <span id="contadorPresentes">...</span></h3>
        <div>
          <button data-acao="todos-presentes" style="padding:6px 10px; cursor:pointer;">Marcar todos</button>
          <button data-acao="todos-ausentes" style="padding:6px 10px; cursor:pointer; margin-left:6px;">Desmarcar todos</button>
        </div>
      </div>
      <table>
        <thead><tr><th style="text-align:center;">Presente</th><th>Nome do Craque</th><th>Posição</th><th>Nível</th><th style="text-align:center;">Ação</th></tr></thead>
        <tbody id="listaJogadores"><tr><td colspan="5" style="text-align:center; color:#888;">Carregando jogadores...</td></tr></tbody>
      </table>
    </div>

    <div class="card">
      <div class="sorteio-header">
        <h3>Times da Noite</h3>
        <div>
          <label style="margin-right:8px; font-size:14px;">Jogadores de linha por time:
            <input type="number" id="tamanhoTime" min="1" max="11" step="1" value="${ESTADO_PELADA.jogadoresPorTime}" style="width:60px; padding:6px;">
          </label>
          <button class="btn-primary" data-acao="sortear">🎲 Sortear Times</button>
          <button data-acao="limpar" style="margin-left:8px; padding:8px 12px; cursor:pointer;">Limpar</button>
        </div>
      </div>
      <div id="painel-geral-times" style="display:flex; gap:20px; flex-wrap:wrap; align-items:flex-start;"></div>
    </div>`;

  carregarPlantel();
  renderTimes();
}

async function carregarPlantel() {
  try {
    const { data: jogadores } = await api.get('/jogadores');
    const tbody = document.getElementById('listaJogadores');
    if (!tbody) return;
    tbody.innerHTML = jogadores.length
      ? jogadores.map((j) => `
          <tr>
            <td style="text-align:center;"><input type="checkbox" data-acao="presenca" data-id="${j.id}" ${j.presente ? 'checked' : ''}></td>
            <td><strong>${esc(j.nome)}</strong></td>
            <td><span style="background:#e9ecef; padding:4px 8px; border-radius:4px; font-size:12px; color:#555;">${esc(j.posicao)}</span></td>
            <td style="white-space:nowrap;">${estrelasHtml(j)}</td>
            <td style="text-align:center;">
              <button data-acao="excluir" data-id="${j.id}" style="background:#dc3545; color:#fff; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">Excluir</button>
            </td>
          </tr>`).join('')
      : '<tr><td colspan="5" style="text-align:center; color:#888;">Nenhum jogador cadastrado.</td></tr>';
    const cont = document.getElementById('contadorPresentes');
    if (cont) cont.textContent = `${jogadores.filter((j) => j.presente).length} de ${jogadores.length}`;
  } catch (err) {
    console.error('Erro ao carregar plantel:', err);
    const tbody = document.getElementById('listaJogadores');
    if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#dc3545;">Não foi possível carregar os jogadores. Tente recarregar a página.</td></tr>';
  }
}

async function removerJogador(id) {
  const r = await Swal.fire({
    title: 'Expulsar jogador?',
    text: 'Ele vai ficar de fora da pelada!',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#ccc',
    confirmButtonText: 'Sim, dar cartão vermelho!',
    cancelButtonText: 'Cancelar'
  });
  if (!r.isConfirmed) return;

  try {
    await api.delete('/jogadores/' + id);
    const E = ESTADO_PELADA; // tira o jogador do sorteio atual, se estiver nele
    E.emQuadra = E.emQuadra.map((t) => t.filter((j) => j.id !== id));
    E.filaEspera = E.filaEspera.filter((j) => j.id !== id);
    E.goleiros = E.goleiros.filter((j) => j.id !== id);
    salvarEstado();
    carregarPlantel();
    renderTimes();
    Swal.fire('Expulso!', 'O jogador foi retirado da lista.', 'success');
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Não foi possível remover o jogador.'), 'error');
  }
}

function renderTimes() {
  const painel = document.getElementById('painel-geral-times');
  if (!painel) return;
  const E = ESTADO_PELADA;

  if (E.emQuadra.length < 2) {
    painel.innerHTML = '<p style="color:#888;">Nenhum sorteio feito ainda.</p>';
    return;
  }

  const cards = E.emQuadra.map((time, i) => {
    const letra = i === 0 ? 'A' : 'B';
    const gk = E.goleiros[i];
    const goleiro = gk ? `<li>🧤 <strong>${esc(gk.nome)}</strong> <em style="color:#888; font-size:12px;">(Goleiro)</em></li>` : '';
    const linha = time
      .map((j) => `<li><strong>${esc(j.nome)}</strong> <em style="color:#888; font-size:12px;">(${esc(j.posicao)})</em> <span style="color:#f5b301; font-size:12px;">${'★'.repeat(j.nota || 3)}</span></li>`)
      .join('');
    return `
      <div style="flex:1; min-width:250px; background:#f9f9f9; padding:15px; border-radius:8px; border:1px solid #ddd;">
        <h3 style="color:#28a745; text-align:center; margin-top:0;">Time ${letra}</h3>
        <p style="text-align:center; margin:0 0 10px; font-size:13px; color:#6b7280;">Média: ${mediaEstrelas(time)} ★</p>
        <ul style="list-style:none; padding:0; margin-bottom:15px;">${goleiro}${linha}</ul>
        <button data-acao="venceu" data-idx="${i}" style="width:100%; padding:10px; background:#007bff; color:#fff; border:none; border-radius:4px; cursor:pointer;">
          🏆 Time ${letra} venceu
        </button>
      </div>`;
  }).join('');

  const fila = E.filaEspera.length
    ? E.filaEspera
        .map((j) => `<li>⏳ <strong>${esc(j.nome)}</strong> <em style="color:#888; font-size:12px;">(${esc(j.posicao)})</em></li>`)
        .join('')
    : '<li style="color:#888; text-align:center;">Vazia</li>';

  painel.innerHTML = `
    ${cards}
    <div style="flex:1; min-width:250px; background:#fff3cd; padding:15px; border-radius:8px; border:1px solid #ffeeba;">
      <h3 style="color:#856404; text-align:center; margin-top:0;">⏳ Fila de Espera</h3>
      <p style="font-size:12px; color:#856404; text-align:center; margin-top:0;">Os ${E.jogadoresPorTime} primeiros entram no próximo jogo.</p>
      <ol style="padding-left:20px; margin:0;">${fila}</ol>
    </div>`;
}

// ---------- TELA: FINANCEIRO ----------
async function telaFinanceiro() {
  setMenuAtivo('menu-financial');
  appContent.innerHTML = `
    <div class="header-title"><h1>Financeiro</h1><p style="color:#666;">Partidas e pagamentos.</p></div>

    <div class="card">
      <h3>Nova Partida</h3>
      <form id="formPartida" class="form-group">
        <input type="number" name="custoTotal" step="0.01" min="0" placeholder="Custo total (R$)" required>
        <button type="submit" class="btn-primary">Criar partida</button>
      </form>
    </div>

    <div class="card">
      <h3>Registrar Pagamento</h3>
      <form id="formPagamento" class="form-group">
        <select name="jogadorId" id="pagamento-jogador" required></select>
        <select name="partidaId" id="pagamento-partida" required></select>
        <input type="number" name="valor" step="0.01" min="0" placeholder="Valor (R$)" required>
        <select name="metodo" required>
          <option value="Pix">Pix</option>
          <option value="Dinheiro">Dinheiro</option>
          <option value="Transferência">Transferência</option>
        </select>
        <select name="status" required>
          <option value="Pago">Pago</option>
          <option value="Pendente">Pendente</option>
        </select>
        <button type="submit" class="btn-primary">Registrar</button>
      </form>
    </div>

    <div class="card">
      <h3>Pagamentos</h3>
      <table>
        <thead><tr><th>Jogador</th><th>Partida</th><th>Valor</th><th>Método</th><th>Status</th></tr></thead>
        <tbody id="listaPagamentos"><tr><td colspan="5" style="text-align:center; color:#888;">Carregando pagamentos...</td></tr></tbody>
      </table>
    </div>`;
  carregarFinanceiro();
}

async function carregarFinanceiro() {
  try {
    const [jog, par, pag] = await Promise.all([api.get('/jogadores'), api.get('/partidas'), api.get('/pagamentos')]);
    const data = (d) => new Date(d).toLocaleDateString('pt-BR');

    const selJog = document.getElementById('pagamento-jogador');
    const selPar = document.getElementById('pagamento-partida');
    if (!selJog || !selPar) return; // o usuário saiu da tela

    selJog.innerHTML = '<option value="">Selecione o Jogador...</option>' +
      jog.data.map((j) => `<option value="${j.id}">${esc(j.nome)} (${esc(j.posicao)})</option>`).join('');
    selPar.innerHTML = '<option value="">Selecione a Partida...</option>' +
      par.data.map((p) => `<option value="${p.id}">Jogo de ${data(p.data)} — ${esc(p.status)} — ${dinheiro(p.custoTotal)}</option>`).join('');

    const tbody = document.getElementById('listaPagamentos');
    if (tbody) {
      tbody.innerHTML = pag.data.length
        ? pag.data.map((p) => `
            <tr>
              <td>${esc(p.jogador?.nome)}</td>
              <td>${p.partida ? data(p.partida.data) : '-'}</td>
              <td>${dinheiro(p.valor)}</td>
              <td>${esc(p.metodo)}</td>
              <td>${esc(p.status)}</td>
            </tr>`).join('')
        : '<tr><td colspan="5" style="text-align:center; color:#888;">Nenhum pagamento registrado.</td></tr>';
    }
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Não foi possível carregar os dados do financeiro.'), 'error');
  }
}

// ---------- TELA: ESTATÍSTICAS ----------
async function telaStats() {
  setMenuAtivo('menu-stats');
  appContent.innerHTML = `
    <div class="header-title"><h1>Estatísticas e Artilharia</h1></div>
    <div class="card">
      <h3>Top 10 Artilheiros</h3>
      <table>
        <thead><tr><th>#</th><th>Jogador</th><th>Gols</th><th>Assistências</th></tr></thead>
        <tbody id="listaArtilharia"><tr><td colspan="4">Carregando...</td></tr></tbody>
      </table>
    </div>`;
  try {
    const { data } = await api.get('/artilharia');
    const tbody = document.getElementById('listaArtilharia');
    if (!tbody) return;
    tbody.innerHTML = data.length
      ? data.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${esc(r.nome)}</strong></td><td>${r.gols}</td><td>${r.assistencias}</td></tr>`).join('')
      : '<tr><td colspan="4" style="text-align:center; color:#888;">Ainda não há estatísticas registradas.</td></tr>';
  } catch (err) {
    const tbody = document.getElementById('listaArtilharia');
    if (tbody) tbody.innerHTML = '<tr><td colspan="4">Não foi possível carregar a artilharia.</td></tr>';
  }
}

// ---------- EVENTOS (delegação: funcionam em qualquer tela) ----------
appContent.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-acao]');
  if (!btn) return;
  const { acao, id, idx, nota } = btn.dataset;
  if (acao === 'sortear') sortearTimes();
  else if (acao === 'limpar') limparTimes();
  else if (acao === 'venceu') registrarVitoria(Number(idx));
  else if (acao === 'excluir') removerJogador(Number(id));
  else if (acao === 'nota') definirNota(Number(id), Number(nota));
  else if (acao === 'todos-presentes') marcarTodos(true);
  else if (acao === 'todos-ausentes') marcarTodos(false);
});

// Marca ou desmarca a presença de um jogador (fica salvo no banco)
appContent.addEventListener('change', async (e) => {
  const box = e.target.closest('[data-acao="presenca"]');
  if (!box) return;
  try {
    await api.patch('/jogadores/' + box.dataset.id, { presente: box.checked });
    carregarPlantel(); // atualiza o contador
  } catch (err) {
    box.checked = !box.checked;
    Swal.fire('Erro', msgErro(err, 'Não foi possível atualizar a presença.'), 'error');
  }
});

async function definirNota(id, nota) {
  try {
    await api.patch('/jogadores/' + id, { nota });
    carregarPlantel();
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Não foi possível salvar o nível.'), 'error');
  }
}

async function marcarTodos(valor) {
  try {
    await api.patch('/jogadores', { presente: valor });
    carregarPlantel();
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Não foi possível atualizar a presença.'), 'error');
  }
}

appContent.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const dados = Object.fromEntries(new FormData(form));
  try {
    if (form.id === 'formJogador') {
      await api.post('/jogadores', dados);
      form.reset();
      carregarPlantel();
      Swal.fire({ title: 'Golo!', text: 'Craque registrado com sucesso!', icon: 'success', confirmButtonColor: '#28a745' });
    } else if (form.id === 'formPartida') {
      await api.post('/partidas', dados);
      form.reset();
      carregarFinanceiro();
      Swal.fire('Pronto!', 'Partida criada.', 'success');
    } else if (form.id === 'formPagamento') {
      await api.post('/pagamentos', dados);
      form.reset();
      carregarFinanceiro();
      Swal.fire('Sucesso!', 'Pagamento registrado!', 'success');
    }
  } catch (err) {
    Swal.fire('Erro', msgErro(err, 'Algo deu errado. Tente de novo.'), 'error');
  }
});

// ---------- LOGIN ----------
function sair() {
  limparToken();
  document.getElementById('btn-sair')?.remove();
  router.navigate('/login');
}

// Coloca o botão "Sair" no menu lateral (uma vez só)
function garantirBotaoSair() {
  if (document.getElementById('btn-sair')) return;
  const nav = document.querySelector('.sidebar nav');
  if (!nav) return;
  const a = document.createElement('a');
  a.id = 'btn-sair';
  a.href = '#';
  a.className = 'menu-item';
  a.textContent = '🚪 Sair';
  a.addEventListener('click', (e) => { e.preventDefault(); sair(); });
  nav.appendChild(a);
}

// Só deixa abrir a tela se houver login
function protegida(tela) {
  return (...args) => {
    if (!getToken()) { router.navigate('/login'); return; }
    document.getElementById('tela-login')?.remove();
    garantirBotaoSair();
    return tela(...args);
  };
}

function telaLogin() {
  if (getToken()) { router.navigate('/'); return; }
  document.getElementById('tela-login')?.remove();

  const el = document.createElement('div');
  el.id = 'tela-login';
  el.innerHTML = `
    <style>
      #tela-login { position:fixed; inset:0; z-index:1000; display:flex; background:#f4f4f5; font-family:Inter, system-ui, sans-serif; color:#1f2937; }
      #tela-login [hidden] { display:none !important; }
      #tela-login .lg-hero { flex:1; display:flex; flex-direction:column; justify-content:center; padding:48px; color:#fff;
        background:linear-gradient(160deg, rgba(0,0,0,.80), rgba(27,94,32,.85)), #14301a; }
      #tela-login .lg-hero h2 { font-size:34px; line-height:1.2; margin:0 0 14px; max-width:420px; }
      #tela-login .lg-hero p { color:#c8f0cb; max-width:380px; margin:0; line-height:1.5; }
      #tela-login .lg-painel { flex:1; display:flex; align-items:center; justify-content:center; padding:24px; overflow:auto; }
      #tela-login .lg-card { width:100%; max-width:380px; background:#fff; border-radius:12px; padding:32px; box-shadow:0 4px 24px rgba(0,0,0,.08); }
      #tela-login .lg-logo { width:44px; height:44px; margin:0 auto 12px; border-radius:50%; background:#e8f5e9; display:flex; align-items:center; justify-content:center; font-size:24px; }
      #tela-login h1 { text-align:center; margin:0 0 4px; font-size:24px; }
      #tela-login .lg-sub { text-align:center; margin:0 0 20px; font-size:13px; color:#6b7280; }
      #tela-login label { display:block; font-size:12px; font-weight:600; margin:12px 0 6px; }
      #tela-login input { width:100%; box-sizing:border-box; padding:10px 12px; border:1px solid #d1d5db; border-radius:6px; font-size:14px; background:#f9fafb; }
      #tela-login input:focus, #tela-login button:focus-visible, #tela-login a:focus-visible { outline:2px solid #2E7D32; outline-offset:2px; }
      #tela-login .lg-linha { display:flex; justify-content:space-between; align-items:baseline; }
      #tela-login .lg-linha label { margin-bottom:6px; }
      #tela-login a { color:#2E7D32; font-weight:600; font-size:12px; text-decoration:none; }
      #tela-login a:hover { text-decoration:underline; }
      #tela-login .lg-senha { position:relative; }
      #tela-login .lg-senha input { padding-right:44px; }
      #tela-login .lg-olho { position:absolute; right:4px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; font-size:16px; padding:6px 8px; }
      #tela-login .lg-erro { margin:12px 0 0; padding:8px 10px; border-radius:6px; background:#fdecea; color:#b3261e; font-size:13px; }
      #tela-login .lg-primario { width:100%; margin-top:16px; padding:11px; border:none; border-radius:6px; background:#2E7D32; color:#fff; font-size:14px; font-weight:700; cursor:pointer; }
      #tela-login .lg-primario:disabled { opacity:.6; cursor:wait; }
      #tela-login .lg-ou { display:flex; align-items:center; gap:10px; margin:16px 0; color:#9ca3af; font-size:12px; }
      #tela-login .lg-ou::before, #tela-login .lg-ou::after { content:''; flex:1; height:1px; background:#e5e7eb; }
      #tela-login .lg-google { width:100%; padding:10px; border:1px solid #d1d5db; border-radius:6px; background:#fff; font-size:14px; font-weight:600; cursor:pointer; }
      #tela-login .lg-troca { text-align:center; margin:18px 0 0; font-size:12px; color:#6b7280; }
      @media (max-width:800px) { #tela-login .lg-hero { display:none; } }
    </style>
    <section class="lg-hero">
      <h2>A gestão da sua pelada levada a sério</h2>
      <p>Organize times, gerencie finanças e acompanhe estatísticas como um profissional.</p>
    </section>
    <section class="lg-painel">
      <div class="lg-card">
        <div class="lg-logo" aria-hidden="true">⚽</div>
        <h1 id="lg-titulo">Bem-vindo</h1>
        <p class="lg-sub" id="lg-sub">Entre na sua conta para continuar.</p>
        <form id="lg-form" novalidate>
          <div id="lg-campo-nome" hidden>
            <label for="lg-nome">Nome</label>
            <input id="lg-nome" type="text" autocomplete="name" placeholder="Seu nome">
          </div>
          <label for="lg-email">E-mail</label>
          <input id="lg-email" type="email" autocomplete="email" placeholder="seu@email.com">
          <div class="lg-linha">
            <label for="lg-senha">Senha</label>
            <a href="#" id="lg-esqueceu">Esqueceu a senha?</a>
          </div>
          <div class="lg-senha">
            <input id="lg-senha" type="password" autocomplete="current-password" placeholder="••••••••">
            <button type="button" class="lg-olho" id="lg-olho" aria-label="Mostrar senha">👁</button>
          </div>
          <p class="lg-erro" id="lg-erro" role="alert" hidden></p>
          <button type="submit" class="lg-primario" id="lg-enviar">Entrar</button>
        </form>
        <div class="lg-ou"><span>ou</span></div>
        <button type="button" class="lg-google" id="lg-google">Continuar com Google</button>
        <p class="lg-troca"><span id="lg-troca-txt">Não tem uma conta?</span> <a href="#" id="lg-troca">Cadastre-se</a></p>
      </div>
    </section>`;
  document.body.appendChild(el);

  const $ = (s) => el.querySelector(s);
  let modo = 'login';

  function definirModo(m) {
    modo = m;
    const cad = m === 'cadastro';
    $('#lg-campo-nome').hidden = !cad;
    $('#lg-titulo').textContent = cad ? 'Criar conta' : 'Bem-vindo';
    $('#lg-sub').textContent = cad ? 'Cadastre-se para começar.' : 'Entre na sua conta para continuar.';
    $('#lg-enviar').textContent = cad ? 'Cadastrar' : 'Entrar';
    $('#lg-troca-txt').textContent = cad ? 'Já tem uma conta?' : 'Não tem uma conta?';
    $('#lg-troca').textContent = cad ? 'Entrar' : 'Cadastre-se';
    $('#lg-senha').autocomplete = cad ? 'new-password' : 'current-password';
    $('#lg-erro').hidden = true;
  }

  $('#lg-troca').addEventListener('click', (e) => {
    e.preventDefault();
    definirModo(modo === 'login' ? 'cadastro' : 'login');
  });

  $('#lg-olho').addEventListener('click', () => {
    const campo = $('#lg-senha');
    const mostrar = campo.type === 'password';
    campo.type = mostrar ? 'text' : 'password';
    $('#lg-olho').setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  });

  $('#lg-esqueceu').addEventListener('click', (e) => {
    e.preventDefault();
    Swal.fire('Em breve', 'A recuperação de senha ainda não está disponível. Fale com o administrador.', 'info');
  });

  $('#lg-google').addEventListener('click', () => {
    Swal.fire('Em breve', 'O login com Google ainda não está disponível. Use e-mail e senha.', 'info');
  });

  $('#lg-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = $('#lg-nome').value.trim();
    const email = $('#lg-email').value.trim();
    const senha = $('#lg-senha').value;
    const erroEl = $('#lg-erro');
    const mostrarErro = (m) => { erroEl.textContent = m; erroEl.hidden = false; };

    erroEl.hidden = true;
    if (!email || !senha || (modo === 'cadastro' && !nome)) return mostrarErro('Preencha todos os campos.');

    const btn = $('#lg-enviar');
    btn.disabled = true;
    try {
      const cad = modo === 'cadastro';
      const { data } = await api.post(cad ? '/auth/cadastro' : '/auth/login', cad ? { nome, email, senha } : { email, senha });
      setToken(data.token);
      el.remove();
      router.navigate('/');
    } catch (err) {
      mostrarErro(msgErro(err, 'Não foi possível entrar. Tente de novo.'));
    } finally {
      btn.disabled = false;
    }
  });

  $('#lg-email').focus();
}

// ---------- ROTAS ----------
router
  .on('/login', telaLogin)
  .on('/', protegida(telaHome))
  .on('/matches', protegida(telaPartidas))
  .on('/financial', protegida(telaFinanceiro))
  .on('/stats', protegida(telaStats))
  .notFound(() => { appContent.innerHTML = '<h1>Página não encontrada</h1>'; });

carregarEstado();
router.resolve(); // sempre por último, depois de registrar todas as rotas