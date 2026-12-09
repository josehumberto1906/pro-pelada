const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');

test('health: com o banco respondendo, devolve ok', async () => {
  const prisma = { $queryRaw: async () => [{ ok: 1 }] };
  assert.deepEqual(await executar({ prisma }), { status: 'ok' });
});

test('health: se o banco falha, o erro sobe (a rota responde 503)', async () => {
  const prisma = { $queryRaw: async () => { throw new Error('sem conexão'); } };
  await assert.rejects(executar({ prisma }), /sem conexão/);
});
