const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');

test('ver-artilharia: junta os nomes ao ranking e troca somas vazias por zero', async () => {
  const prisma = {
    estatistica: {
      groupBy: async () => [
        { jogadorId: 2, _sum: { gols: 5, assistencias: null } },
        { jogadorId: 1, _sum: { gols: 3, assistencias: 2 } }
      ]
    },
    jogador: { findMany: async () => [{ id: 1, nome: 'Ana' }, { id: 2, nome: 'Beto' }] }
  };
  const r = await executar({ prisma });
  assert.deepEqual(r, [
    { jogadorId: 2, nome: 'Beto', gols: 5, assistencias: 0 },
    { jogadorId: 1, nome: 'Ana', gols: 3, assistencias: 2 }
  ]);
});

test('ver-artilharia: pede só os 10 primeiros, em ordem decrescente de gols', async () => {
  let args;
  const prisma = {
    estatistica: { groupBy: async (a) => { args = a; return []; } },
    jogador: { findMany: async () => [] }
  };
  await executar({ prisma });
  assert.equal(args.take, 10);
  assert.deepEqual(args.orderBy, { _sum: { gols: 'desc' } });
});
