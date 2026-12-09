const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('registrar-estatistica: grava o desempenho informado', async () => {
  let args;
  const prisma = { estatistica: { create: async (a) => { args = a; return { id: 1, ...a.data }; } } };
  const dados = { jogadorId: 1, partidaId: 1, gols: 2, assistencias: 1, cartoesAmarelos: 0, cartaoVermelho: false };
  await executar({ prisma }, dados);
  assert.deepEqual(args, { data: dados });
});

test('registrar-estatistica: schema usa zero e "sem vermelho" por padrão', () => {
  const r = corpo.parse({ jogadorId: '3', partidaId: '4' });
  assert.deepEqual(r, { jogadorId: 3, partidaId: 4, gols: 0, assistencias: 0, cartoesAmarelos: 0, cartaoVermelho: false });
});

test('registrar-estatistica: schema recusa contagens negativas, quebradas ou exageradas', () => {
  const base = { jogadorId: 1, partidaId: 1 };
  assert.equal(corpo.safeParse({ ...base, gols: -1 }).success, false);
  assert.equal(corpo.safeParse({ ...base, gols: 1.5 }).success, false);
  assert.equal(corpo.safeParse({ ...base, gols: 100 }).success, false);
  assert.equal(corpo.safeParse({ ...base, cartaoVermelho: 'sim' }).success, false);
});
