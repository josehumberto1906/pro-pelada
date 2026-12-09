const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');

test('ver-perfil: devolve só id e nome de quem está logado', () => {
  const r = executar({}, { id: 5, nome: 'Ana', extra: 'não deve sair' });
  assert.deepEqual(r, { id: 5, nome: 'Ana' });
});
