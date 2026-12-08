const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { executar } = require('./handler');

const auth = { gerarToken: (u) => `token-${u.id}` };

test('cadastrar: guarda só o hash da senha, nunca a senha', async () => {
  let gravado;
  const prisma = { usuario: { create: async ({ data }) => { gravado = data; return { id: 1, ...data }; } } };
  const r = await executar({ prisma, auth, config: { cadastroAberto: true } }, { nome: 'Ana', email: 'ana@x.com', senha: 'SenhaSecreta123' });
  assert.notEqual(gravado.senhaHash, 'SenhaSecreta123');
  assert.equal(await bcrypt.compare('SenhaSecreta123', gravado.senhaHash), true);
  assert.equal(JSON.stringify(r).includes('senhaHash'), false);
});

test('cadastrar: com cadastro fechado, nem chega ao banco', async () => {
  let chamou = false;
  const prisma = { usuario: { create: async () => { chamou = true; } } };
  await assert.rejects(
    executar({ prisma, auth, config: { cadastroAberto: false } }, { nome: 'Ana', email: 'ana@x.com', senha: 'SenhaSecreta123' }),
    (e) => e.status === 403
  );
  assert.equal(chamou, false);
});
