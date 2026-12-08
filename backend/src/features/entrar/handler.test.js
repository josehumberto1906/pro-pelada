const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { executar } = require('./handler');

const auth = { gerarToken: (u) => `token-${u.id}` };
const prismaCom = (usuario) => ({ usuario: { findUnique: async () => usuario } });

test('entrar: senha correta devolve token e dados do usuário', async () => {
  const senhaHash = await bcrypt.hash('SenhaSecreta123', 4);
  const r = await executar(
    { prisma: prismaCom({ id: 7, nome: 'Ana', email: 'ana@x.com', senhaHash }), auth },
    { email: 'ana@x.com', senha: 'SenhaSecreta123' }
  );
  assert.equal(r.token, 'token-7');
  assert.deepEqual(r.usuario, { id: 7, nome: 'Ana', email: 'ana@x.com' });
});

test('entrar: senha errada responde 401 genérico', async () => {
  const senhaHash = await bcrypt.hash('SenhaSecreta123', 4);
  await assert.rejects(
    executar({ prisma: prismaCom({ id: 7, nome: 'Ana', email: 'ana@x.com', senhaHash }), auth }, { email: 'ana@x.com', senha: 'outra-senha' }),
    (e) => e.status === 401 && e.message === 'E-mail ou senha incorretos'
  );
});

test('entrar: e-mail inexistente responde 401 genérico', async () => {
  await assert.rejects(
    executar({ prisma: prismaCom(null), auth }, { email: 'x@x.com', senha: 'qualquer-coisa' }),
    (e) => e.status === 401 && e.message === 'E-mail ou senha incorretos'
  );
});
