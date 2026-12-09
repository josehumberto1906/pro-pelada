const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { query } = require('./schema');

test('listar-partidas: mais recentes primeiro, com paginação', async () => {
  let args;
  const prisma = { partida: { findMany: async (a) => { args = a; return []; } } };
  await executar({ prisma }, { limite: 20, pagina: 2 });
  assert.deepEqual(args, { orderBy: { data: 'desc' }, take: 20, skip: 20 });
});

test('listar-partidas: padrão de 100 por página', () => {
  assert.deepEqual(query.parse({}), { limite: 100, pagina: 1 });
});
