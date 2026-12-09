const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { params } = require('./schema');

test('remover-jogador: apaga pelo id e confirma', async () => {
  let args;
  const prisma = { jogador: { delete: async (a) => { args = a; } } };
  const r = await executar({ prisma }, { id: 9 });
  assert.deepEqual(args, { where: { id: 9 } });
  assert.equal(r.mensagem, 'Jogador removido');
});

test('remover-jogador: se o banco não achar o jogador, o erro sobe (a API responde 404)', async () => {
  const prisma = { jogador: { delete: async () => { const e = new Error('x'); e.code = 'P2025'; throw e; } } };
  await assert.rejects(executar({ prisma }, { id: 9 }), (e) => e.code === 'P2025');
});

test('remover-jogador: schema só aceita id inteiro positivo', () => {
  assert.equal(params.parse({ id: '7' }).id, 7);
  for (const id of ['abc', '0', '-1', '1.5']) {
    assert.equal(params.safeParse({ id }).success, false, id);
  }
});
