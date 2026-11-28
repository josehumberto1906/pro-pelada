require('dotenv').config();
const express = require('express');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());

const POSICOES = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meio-Campo', 'Atacante'];
const erro = (res, status, msg) => res.status(status).json({ erro: msg });

function tratar(res, error, msg) {
  if (error.code === 'P2025') return erro(res, 404, 'Registro não encontrado');
  if (error.code === 'P2003') return erro(res, 400, 'Jogador ou partida inexistente');
  console.error(error);
  return erro(res, 500, msg);
}

app.get(['/health', '/api/health'], async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch (e) {
    res.status(503).json({ status: 'erro' });
  }
});

// ---------- JOGADORES ----------
app.get('/api/jogadores', async (req, res) => {
  try {
    res.json(await prisma.jogador.findMany({ orderBy: { nome: 'asc' } }));
  } catch (e) { tratar(res, e, 'Erro ao buscar jogadores'); }
});

app.post('/api/jogadores', async (req, res) => {
  const nome = String(req.body.nome || '').trim();
  const { posicao } = req.body;
  if (!nome) return erro(res, 400, 'Nome é obrigatório');
  if (!POSICOES.includes(posicao)) return erro(res, 400, 'Posição inválida');
  try {
    res.status(201).json(await prisma.jogador.create({ data: { nome, posicao } }));
  } catch (e) { tratar(res, e, 'Erro ao criar jogador'); }
});
// Presença: marca ou desmarca um jogador
app.patch('/api/jogadores/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (Number.isNaN(id) || typeof req.body.presente !== 'boolean') return erro(res, 400, 'Dados inválidos');
  try {
    res.json(await prisma.jogador.update({ where: { id }, data: { presente: req.body.presente } }));
  } catch (e) { tratar(res, e, 'Erro ao atualizar presença'); }
});

// Presença: marca ou desmarca todos
app.patch('/api/jogadores', async (req, res) => {
  if (typeof req.body.presente !== 'boolean') return erro(res, 400, 'Dados inválidos');
  try {
    const r = await prisma.jogador.updateMany({ data: { presente: req.body.presente } });
    res.json({ atualizados: r.count });
  } catch (e) { tratar(res, e, 'Erro ao atualizar presença'); }
});

app.delete('/api/jogadores/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (Number.isNaN(id)) return erro(res, 400, 'ID inválido');
  try {
    await prisma.jogador.delete({ where: { id } });
    res.json({ mensagem: 'Jogador removido' });
  } catch (e) { tratar(res, e, 'Erro ao remover jogador'); }
});

// ---------- PARTIDAS ----------
app.get('/api/partidas', async (req, res) => {
  try {
    res.json(await prisma.partida.findMany({ orderBy: { data: 'desc' } }));
  } catch (e) { tratar(res, e, 'Erro ao buscar partidas'); }
});

app.post('/api/partidas', async (req, res) => {
  const custoTotal = parseFloat(req.body.custoTotal);
  if (Number.isNaN(custoTotal)) return erro(res, 400, 'Custo total inválido');
  try {
    const data = { custoTotal };
    if (req.body.status) data.status = req.body.status;
    res.status(201).json(await prisma.partida.create({ data }));
  } catch (e) { tratar(res, e, 'Erro ao criar partida'); }
});

// ---------- PAGAMENTOS ----------
app.get('/api/pagamentos', async (req, res) => {
  try {
    res.json(await prisma.pagamento.findMany({
      include: { jogador: true, partida: true },
      orderBy: { id: 'desc' }
    }));
  } catch (e) { tratar(res, e, 'Erro ao buscar pagamentos'); }
});

app.post('/api/pagamentos', async (req, res) => {
  const valor = parseFloat(req.body.valor);
  const jogadorId = parseInt(req.body.jogadorId);
  const partidaId = parseInt(req.body.partidaId);
  if ([valor, jogadorId, partidaId].some(Number.isNaN)) return erro(res, 400, 'Dados inválidos');
  try {
    const { metodo, status } = req.body;
    res.status(201).json(await prisma.pagamento.create({
      data: { valor, metodo, status, jogadorId, partidaId }
    }));
  } catch (e) { tratar(res, e, 'Erro ao registrar pagamento'); }
});

// ---------- ESTATÍSTICAS ----------
app.post('/api/estatisticas', async (req, res) => {
  const jogadorId = parseInt(req.body.jogadorId);
  const partidaId = parseInt(req.body.partidaId);
  if (Number.isNaN(jogadorId) || Number.isNaN(partidaId)) return erro(res, 400, 'Dados inválidos');
  try {
    res.status(201).json(await prisma.estatistica.create({
      data: {
        gols: parseInt(req.body.gols) || 0,
        assistencias: parseInt(req.body.assistencias) || 0,
        cartoesAmarelos: parseInt(req.body.cartoesAmarelos) || 0,
        cartaoVermelho: Boolean(req.body.cartaoVermelho),
        jogadorId, partidaId
      }
    }));
  } catch (e) { tratar(res, e, 'Erro ao registrar estatísticas'); }
});

app.get('/api/artilharia', async (req, res) => {
  try {
    const ranking = await prisma.estatistica.groupBy({
      by: ['jogadorId'],
      _sum: { gols: true, assistencias: true },
      orderBy: { _sum: { gols: 'desc' } },
      take: 10
    });
    const jogadores = await prisma.jogador.findMany({
      where: { id: { in: ranking.map(r => r.jogadorId) } }
    });
    const nomes = new Map(jogadores.map(j => [j.id, j.nome]));
    res.json(ranking.map(r => ({
      jogadorId: r.jogadorId,
      nome: nomes.get(r.jogadorId),
      gols: r._sum.gols || 0,
      assistencias: r._sum.assistencias || 0
    })));
  } catch (e) { tratar(res, e, 'Erro ao buscar artilharia'); }
});

app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));