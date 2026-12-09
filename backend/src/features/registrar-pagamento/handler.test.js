const { test } = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('./handler');
const { corpo } = require('./schema');

test('registrar-pagamento: grava os dados validados', async () => {
  let args;
  const prisma = { pagamento: { create: async (a) => { args = a; return { id: 1, ...a.data }; } } };
  const dados = { jogadorId: 1, partidaId: 2, valor: 30, metodo: 'Pix', status: 'Pago' };
  await executar({ prisma }, dados);
  assert.deepEqual(args, { data: dados });
});

test('registrar-pagamento: schema converte textos numéricos e usa "Pendente" por padrão', () => {
  const r = corpo.parse({ jogadorId: '1', partidaId: '2', valor: '25.5', metodo: 'Dinheiro' });
  assert.deepEqual(r, { jogadorId: 1, partidaId: 2, valor: 25.5, metodo: 'Dinheiro', status: 'Pendente' });
});

test('registrar-pagamento: schema recusa valor, método, status e ids inválidos', () => {
  const base = { jogadorId: 1, partidaId: 1, valor: 10, metodo: 'Pix', status: 'Pago' };
  assert.equal(corpo.safeParse(base).success, true);
  assert.equal(corpo.safeParse({ ...base, valor: -1 }).success, false);
  assert.equal(corpo.safeParse({ ...base, valor: 0 }).success, false);
  assert.equal(corpo.safeParse({ ...base, metodo: 'Cheque' }).success, false);
  assert.equal(corpo.safeParse({ ...base, status: 'Talvez' }).success, false);
  assert.equal(corpo.safeParse({ ...base, jogadorId: 0 }).success, false);
  assert.equal(corpo.safeParse({ ...base, extra: 1 }).success, false);
});
