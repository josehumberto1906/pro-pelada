// Testes da API inteira com banco falso: acesso indevido, validação, limites,
// erros sem vazamento e cabeçalhos de segurança.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const {
  criarAppDeTeste, criarPrismaFalso,
  tokenAssinadoPorOutroSegredo, tokenVencido, tokenSemAssinatura
} = require('./shared/testes');

const ROTAS_PROTEGIDAS = [
  ['get', '/api/auth/me'],
  ['get', '/api/jogadores'],
  ['post', '/api/jogadores'],
  ['patch', '/api/jogadores'],
  ['patch', '/api/jogadores/1'],
  ['delete', '/api/jogadores/1'],
  ['get', '/api/partidas'],
  ['post', '/api/partidas'],
  ['get', '/api/pagamentos'],
  ['post', '/api/pagamentos'],
  ['post', '/api/estatisticas'],
  ['get', '/api/artilharia']
];

describe('acesso indevido', () => {
  for (const [metodo, caminho] of ROTAS_PROTEGIDAS) {
    test(`${metodo.toUpperCase()} ${caminho} sem token responde 401`, async () => {
      const { app } = criarAppDeTeste();
      const r = await request(app)[metodo](caminho).send({});
      assert.equal(r.status, 401);
      assert.equal(r.body.erro, 'Faça login para continuar');
    });
  }

  const invalidos = {
    'token assinado por outro segredo': tokenAssinadoPorOutroSegredo,
    'token vencido': tokenVencido,
    'token sem assinatura (alg none)': tokenSemAssinatura
  };
  for (const [nome, gerar] of Object.entries(invalidos)) {
    test(`${nome} é recusado`, async () => {
      const { app } = criarAppDeTeste();
      const r = await request(app).get('/api/jogadores').set('Authorization', `Bearer ${gerar()}`);
      assert.equal(r.status, 401);
    });
  }

  test('cabeçalho sem "Bearer" é recusado', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await request(app).get('/api/jogadores').set('Authorization', token);
    assert.equal(r.status, 401);
  });

  test('token válido acessa a rota', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await request(app).get('/api/jogadores').set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 200);
    assert.equal(r.body[0].nome, 'Ana');
  });

  test('rota inexistente em /api responde 404 em JSON (depois do login)', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await request(app).get('/api/nada').set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 404);
    assert.equal(r.body.erro, 'Rota não encontrada');
  });
});

describe('cadastro e login', () => {
  const dados = { nome: 'Maria', email: 'Maria@Exemplo.com', senha: 'SenhaSecreta123' };

  test('cadastro aberto cria conta, normaliza o e-mail e devolve token', async () => {
    const { app } = criarAppDeTeste();
    const r = await request(app).post('/api/auth/cadastro').send(dados);
    assert.equal(r.status, 201);
    assert.equal(r.body.usuario.email, 'maria@exemplo.com');
    assert.ok(r.body.token);
    assert.equal(r.body.senha, undefined);
    assert.equal(r.body.senhaHash, undefined);
  });

  test('cadastro fechado responde 403', async () => {
    const { app } = criarAppDeTeste({ env: { CADASTRO_ABERTO: 'false' } });
    const r = await request(app).post('/api/auth/cadastro').send(dados);
    assert.equal(r.status, 403);
  });

  test('cadastro fica fechado quando a variável não existe', async () => {
    const { app } = criarAppDeTeste({ config: { cadastroAberto: false } });
    const r = await request(app).post('/api/auth/cadastro').send(dados);
    assert.equal(r.status, 403);
  });

  test('senha curta é recusada com detalhes por campo', async () => {
    const { app } = criarAppDeTeste();
    const r = await request(app).post('/api/auth/cadastro').send({ ...dados, senha: '123' });
    assert.equal(r.status, 400);
    assert.equal(r.body.detalhes[0].campo, 'senha');
  });

  test('e-mail repetido responde 409', async () => {
    const { app } = criarAppDeTeste();
    await request(app).post('/api/auth/cadastro').send(dados);
    const r = await request(app).post('/api/auth/cadastro').send(dados);
    assert.equal(r.status, 409);
  });

  test('login correto devolve token que abre rotas protegidas', async () => {
    const { app } = criarAppDeTeste();
    await request(app).post('/api/auth/cadastro').send(dados);
    const login = await request(app).post('/api/auth/login').send({ email: 'maria@exemplo.com', senha: dados.senha });
    assert.equal(login.status, 200);
    const r = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.nome, 'Maria');
  });

  test('senha errada e e-mail inexistente dão a mesma resposta', async () => {
    const { app } = criarAppDeTeste();
    await request(app).post('/api/auth/cadastro').send(dados);
    const a = await request(app).post('/api/auth/login').send({ email: 'maria@exemplo.com', senha: 'errada-errada' });
    const b = await request(app).post('/api/auth/login').send({ email: 'ninguem@exemplo.com', senha: 'errada-errada' });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.deepEqual(a.body, b.body);
  });

  test('a senha nunca aparece nos logs', async () => {
    const { app, logs } = criarAppDeTeste();
    await request(app).post('/api/auth/cadastro').send(dados);
    await request(app).post('/api/auth/login').send({ email: 'maria@exemplo.com', senha: dados.senha });
    assert.ok(logs.length > 0);
    assert.equal(JSON.stringify(logs).includes(dados.senha), false);
  });
});

describe('limite de tentativas', () => {
  test('depois de várias tentativas falhas de login, responde 429', async () => {
    const { app } = criarAppDeTeste({ config: { limiteLogin: 3 } });
    for (let i = 0; i < 3; i++) {
      const r = await request(app).post('/api/auth/login').send({ email: 'a@b.com', senha: 'senha-errada' });
      assert.equal(r.status, 401);
    }
    const bloqueada = await request(app).post('/api/auth/login').send({ email: 'a@b.com', senha: 'senha-errada' });
    assert.equal(bloqueada.status, 429);
    assert.match(bloqueada.body.erro, /Muitas tentativas/);
  });

  test('logins corretos não consomem o limite', async () => {
    const { app } = criarAppDeTeste({ config: { limiteLogin: 2 } });
    await request(app).post('/api/auth/cadastro').send({ nome: 'Ana', email: 'ana@exemplo.com', senha: 'SenhaSecreta123' });
    for (let i = 0; i < 5; i++) {
      const r = await request(app).post('/api/auth/login').send({ email: 'ana@exemplo.com', senha: 'SenhaSecreta123' });
      assert.equal(r.status, 200);
    }
  });

  test('o limite geral também existe', async () => {
    const { app, token } = criarAppDeTeste({ config: { limiteGeral: 3 } });
    for (let i = 0; i < 3; i++) {
      await request(app).get('/api/jogadores').set('Authorization', `Bearer ${token}`);
    }
    const r = await request(app).get('/api/jogadores').set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 429);
  });
});

describe('validação de entrada', () => {
  const com = (t) => (req) => req.set('Authorization', `Bearer ${t}`);

  test('jogador com posição inválida é recusado', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).post('/api/jogadores')).send({ nome: 'Beto', posicao: 'Piloto' });
    assert.equal(r.status, 400);
    assert.equal(r.body.detalhes[0].campo, 'posicao');
  });

  test('jogador com campo desconhecido é recusado (strict)', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).post('/api/jogadores')).send({ nome: 'Beto', posicao: 'Volante', admin: true });
    assert.equal(r.status, 400);
  });

  test('jogador válido é criado com o nome sem espaços nas pontas', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).post('/api/jogadores')).send({ nome: '  Beto  ', posicao: 'Volante' });
    assert.equal(r.status, 201);
    assert.equal(r.body.nome, 'Beto');
  });

  test('nota fora de 1 a 5 é recusada', async () => {
    const { app, token } = criarAppDeTeste();
    for (const nota of [0, 6, 2.5, '3']) {
      const r = await com(token)(request(app).patch('/api/jogadores/1')).send({ nota });
      assert.equal(r.status, 400, `nota ${JSON.stringify(nota)}`);
    }
  });

  test('PATCH sem nenhum campo é recusado', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).patch('/api/jogadores/1')).send({});
    assert.equal(r.status, 400);
  });

  test('presença e nota válidas são aceitas', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).patch('/api/jogadores/7')).send({ presente: false, nota: 5 });
    assert.equal(r.status, 200);
    assert.equal(r.body.id, 7);
    assert.equal(r.body.nota, 5);
    assert.equal(r.body.presente, false);
  });

  test('id que não é número é recusado', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).delete('/api/jogadores/abc'));
    assert.equal(r.status, 400);
  });

  test('pagamento com valor negativo é recusado', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).post('/api/pagamentos')).send({ jogadorId: 1, partidaId: 1, valor: -5, metodo: 'Pix', status: 'Pago' });
    assert.equal(r.status, 400);
  });

  test('pagamento válido recebe status padrão "Pendente"', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).post('/api/pagamentos')).send({ jogadorId: '1', partidaId: '1', valor: '25.5', metodo: 'Pix' });
    assert.equal(r.status, 201);
    assert.equal(r.body.status, 'Pendente');
    assert.equal(r.body.valor, 25.5);
  });

  test('paginação fora dos limites é recusada', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await com(token)(request(app).get('/api/jogadores?limite=100000'));
    assert.equal(r.status, 400);
  });
});

describe('limites de tamanho e erros', () => {
  test('corpo grande demais responde 413', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await request(app).post('/api/jogadores').set('Authorization', `Bearer ${token}`)
      .send({ nome: 'x'.repeat(20000), posicao: 'Volante' });
    assert.equal(r.status, 413);
  });

  test('JSON quebrado responde 400', async () => {
    const { app, token } = criarAppDeTeste();
    const r = await request(app).post('/api/jogadores').set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json').send('{"nome": ');
    assert.equal(r.status, 400);
    assert.equal(r.body.erro, 'JSON inválido');
  });

  test('erro interno não vaza detalhes para o cliente, mas vai para o log', async () => {
    const prisma = criarPrismaFalso();
    prisma.jogador.findMany = async () => { throw new Error('senha-do-banco-vazou postgres://admin:123@db'); };
    const { app, token, logs } = criarAppDeTeste({ prisma });
    const r = await request(app).get('/api/jogadores').set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 500);
    assert.equal(JSON.stringify(r.body).includes('postgres'), false);
    assert.equal(JSON.stringify(r.body).includes('vazou'), false);
    assert.ok(logs.some((l) => l.nivel === 'erro' && l.erro.includes('vazou')));
  });

  test('registro inexistente (P2025) vira 404', async () => {
    const prisma = criarPrismaFalso();
    prisma.jogador.delete = async () => { const e = new Error('x'); e.code = 'P2025'; throw e; };
    const { app, token } = criarAppDeTeste({ prisma });
    const r = await request(app).delete('/api/jogadores/99').set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 404);
  });
});

describe('cabeçalhos, saúde e rastreio', () => {
  test('helmet aplica cabeçalhos de segurança e não revela o Express', async () => {
    const { app } = criarAppDeTeste();
    const r = await request(app).get('/health');
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.ok(r.headers['content-security-policy']);
    assert.equal(r.headers['x-powered-by'], undefined);
  });

  test('toda resposta traz X-Request-Id, e o log usa o mesmo id', async () => {
    const { app, token, logs } = criarAppDeTeste();
    const r = await request(app).get('/api/jogadores').set('Authorization', `Bearer ${token}`);
    const id = r.headers['x-request-id'];
    assert.ok(id);
    assert.ok(logs.some((l) => l.id === id && l.status === 200));
  });

  test('o log de acesso não registra a query string nem o token', async () => {
    const { app, token, logs } = criarAppDeTeste();
    await request(app).get('/api/jogadores?pagina=2').set('Authorization', `Bearer ${token}`);
    const texto = JSON.stringify(logs);
    assert.equal(texto.includes('pagina=2'), false);
    assert.equal(texto.includes(token), false);
  });

  test('health é público e responde ok', async () => {
    const { app } = criarAppDeTeste();
    const r = await request(app).get('/health');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { status: 'ok' });
  });

  test('health responde 503 sem detalhes quando o banco cai', async () => {
    const prisma = criarPrismaFalso();
    prisma.$queryRaw = async () => { throw new Error('conexão recusada em 10.0.0.5'); };
    const { app } = criarAppDeTeste({ prisma });
    const r = await request(app).get('/api/health');
    assert.equal(r.status, 503);
    assert.deepEqual(r.body, { status: 'erro' });
  });

  test('health não gera linha de log (não polui)', async () => {
    const { app, logs } = criarAppDeTeste();
    await request(app).get('/health');
    assert.equal(logs.length, 0);
  });
});
