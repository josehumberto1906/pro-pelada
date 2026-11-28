// ==========================================
// PRO-PELADA — FRONT-END (SPA com Navigo)
// Requer no index.html (antes deste arquivo): Navigo, axios, SweetAlert2 e confetti
// ==========================================

// ---------- CONFIGURAÇÃO ----------
const api = axios.create({ baseURL: '/api' }); // caminho relativo: o nginx repassa para a API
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
    ESTADO_PELADA.emQuadra = [embaralhada.slice(0, T), embaralhada.slice(T, T * 2)];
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
        <thead><tr><th style="text-align:center;">Presente</th><th>Nome do Craque</th><th>Posição</th><th style="text-align:center;">Ação</th></tr></thead>
        <tbody id="listaJogadores"><tr><td colspan="4" style="text-align:center; color:#888;">Carregando jogadores...</td></tr></tbody>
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
            <td style="text-align:center;">
              <button data-acao="excluir" data-id="${j.id}" style="background:#dc3545; color:#fff; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">Excluir</button>
            </td>
          </tr>`).join('')
      : '<tr><td colspan="4" style="text-align:center; color:#888;">Nenhum jogador cadastrado.</td></tr>';
    const cont = document.getElementById('contadorPresentes');
    if (cont) cont.textContent = `${jogadores.filter((j) => j.presente).length} de ${jogadores.length}`;
  } catch (err) {
    console.error('Erro ao carregar plantel:', err);
    const tbody = document.getElementById('listaJogadores');
    if (tbody) tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:#dc3545;">Não foi possível carregar os jogadores. Tente recarregar a página.</td></tr>';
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
      .map((j) => `<li><strong>${esc(j.nome)}</strong> <em style="color:#888; font-size:12px;">(${esc(j.posicao)})</em></li>`)
      .join('');
    return `
      <div style="flex:1; min-width:250px; background:#f9f9f9; padding:15px; border-radius:8px; border:1px solid #ddd;">
        <h3 style="color:#28a745; text-align:center; margin-top:0;">Time ${letra}</h3>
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
  const { acao, id, idx } = btn.dataset;
  if (acao === 'sortear') sortearTimes();
  else if (acao === 'limpar') limparTimes();
  else if (acao === 'venceu') registrarVitoria(Number(idx));
  else if (acao === 'excluir') removerJogador(Number(id));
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

// ---------- ROTAS ----------
router
  .on('/', telaHome)
  .on('/matches', telaPartidas)
  .on('/financial', telaFinanceiro)
  .on('/stats', telaStats)
  .notFound(() => { appContent.innerHTML = '<h1>Página não encontrada</h1>'; });

carregarEstado();
router.resolve(); // sempre por último, depois de registrar todas as rotas