const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('criar-jogador: grava nome e posição', async () => {
  let args;
  const prisma = { jogador: { create: async (a) => { args = a; return { id: 1, ...a.data }; } } };
  const r = await executar({ prisma }, { nome: 'Beto', posicao: 'Volante' });
  assert.deepEqual(args, { data: { nome: 'Beto', posicao: 'Volante' } });
  assert.equal(r.id, 1);
});

test('criar-jogador: schema tira espaços e recusa posição inválida, nome curto e campo extra', () => {
  assert.equal(corpo.parse({ nome: '  Beto ', posicao: 'Lateral' }).nome, 'Beto');
  assert.equal(corpo.safeParse({ nome: 'Beto', posicao: 'Piloto' }).success, false);
  assert.equal(corpo.safeParse({ nome: 'B', posicao: 'Lateral' }).success, false);
  assert.equal(corpo.safeParse({ nome: 'x'.repeat(61), posicao: 'Lateral' }).success, false);
  assert.equal(corpo.safeParse({ nome: 'Beto', posicao: 'Lateral', admin: true }).success, false);
});
