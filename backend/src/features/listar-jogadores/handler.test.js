const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { query } = require('./schema');

test('listar-jogadores: ordena por nome e aplica a paginação', async () => {
  let args;
  const prisma = { jogador: { findMany: async (a) => { args = a; return []; } } };
  await executar({ prisma }, { limite: 50, pagina: 3 });
  assert.deepEqual(args, { orderBy: { nome: 'asc' }, take: 50, skip: 100 });
});

test('listar-jogadores: schema usa 200 por página por padrão e recusa excesso', () => {
  assert.deepEqual(query.parse({}), { limite: 200, pagina: 1 });
  assert.equal(query.safeParse({ limite: '501' }).success, false);
  assert.equal(query.safeParse({ pagina: '0' }).success, false);
  assert.equal(query.parse({ limite: '10', pagina: '2' }).limite, 10);
});
