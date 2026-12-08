const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { carregarConfig } = require('./config');

describe('configuração', () => {
  test('recusa iniciar sem JWT_SECRET', () => {
    assert.throws(() => carregarConfig({}), /JWT_SECRET/);
  });

  test('recusa JWT_SECRET curto', () => {
    assert.throws(() => carregarConfig({ JWT_SECRET: 'curto' }), /32 caracteres/);
  });

  test('cadastro fica fechado por padrão', () => {
    const c = carregarConfig({ JWT_SECRET: 'x'.repeat(32) });
    assert.equal(c.cadastroAberto, false);
  });

  test('cadastro só abre com "true" exato', () => {
    assert.equal(carregarConfig({ JWT_SECRET: 'x'.repeat(32), CADASTRO_ABERTO: 'true' }).cadastroAberto, true);
    assert.equal(carregarConfig({ JWT_SECRET: 'x'.repeat(32), CADASTRO_ABERTO: 'sim' }).cadastroAberto, false);
  });

  test('usa valores padrão seguros', () => {
    const c = carregarConfig({ JWT_SECRET: 'x'.repeat(32) });
    assert.equal(c.porta, 3000);
    assert.equal(c.jwtExpira, '12h');
    assert.equal(c.limiteLogin, 10);
    assert.equal(c.limitePayload, '10kb');
  });
});
