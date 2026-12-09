const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('criar-partida: grava o custo informado', async () => {
  let args;
  const prisma = { partida: { create: async (a) => { args = a; return { id: 1, ...a.data }; } } };
  await executar({ prisma }, { custoTotal: 120 });
  assert.deepEqual(args, { data: { custoTotal: 120 } });
});

test('criar-partida: schema aceita número ou texto numérico e recusa zero, negativo e exagero', () => {
  assert.equal(corpo.parse({ custoTotal: '150.5' }).custoTotal, 150.5);
  assert.equal(corpo.safeParse({ custoTotal: 0 }).success, false);
  assert.equal(corpo.safeParse({ custoTotal: -10 }).success, false);
  assert.equal(corpo.safeParse({ custoTotal: 100001 }).success, false);
  assert.equal(corpo.safeParse({ custoTotal: 'abc' }).success, false);
});

test('criar-partida: status só aceita os valores do domínio', () => {
  assert.equal(corpo.safeParse({ custoTotal: 10, status: 'Finalizada' }).success, true);
  assert.equal(corpo.safeParse({ custoTotal: 10, status: 'Qualquer' }).success, false);
});
