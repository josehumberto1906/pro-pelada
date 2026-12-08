const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('atualizar: envia ao banco só os campos informados', async () => {
  let chamada;
  const prisma = { jogador: { update: async (args) => { chamada = args; return { id: 3 }; } } };
  await executar({ prisma }, { id: 3, nota: 4 });
  assert.deepEqual(chamada, { where: { id: 3 }, data: { nota: 4 } });
});

test('schema: aceita presença, nota ou os dois; recusa vazio e campos extras', () => {
  assert.equal(corpo.safeParse({ presente: true }).success, true);
  assert.equal(corpo.safeParse({ nota: 5 }).success, true);
  assert.equal(corpo.safeParse({ presente: false, nota: 1 }).success, true);
  assert.equal(corpo.safeParse({}).success, false);
  assert.equal(corpo.safeParse({ nota: 3, nome: 'Hacker' }).success, false);
});
