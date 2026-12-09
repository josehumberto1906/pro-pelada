const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');

test('listar-pagamentos: traz jogador e partida, mais novos primeiro, paginado', async () => {
  let args;
  const prisma = { pagamento: { findMany: async (a) => { args = a; return []; } } };
  await executar({ prisma }, { limite: 10, pagina: 1 });
  assert.deepEqual(args, {
    include: { jogador: true, partida: true },
    orderBy: { id: 'desc' },
    take: 10,
    skip: 0
  });
});
