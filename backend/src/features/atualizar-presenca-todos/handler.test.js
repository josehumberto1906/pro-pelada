const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('atualizar-presenca-todos: aplica a presença a todos e devolve quantos mudaram', async () => {
  let args;
  const prisma = { jogador: { updateMany: async (a) => { args = a; return { count: 22 }; } } };
  const r = await executar({ prisma }, { presente: false });
  assert.deepEqual(args, { data: { presente: false } });
  assert.deepEqual(r, { atualizados: 22 });
});

test('atualizar-presenca-todos: schema exige um booleano de verdade', () => {
  assert.equal(corpo.safeParse({ presente: true }).success, true);
  assert.equal(corpo.safeParse({ presente: 'true' }).success, false);
  assert.equal(corpo.safeParse({}).success, false);
});
