// Auxiliares dos testes: uma API completa com banco falso (sem PostgreSQL).
const jwt = require('jsonwebtoken');
const { criarApp } = require('../app');
const { carregarConfig } = require('../config');
const { criarLogger } = require('./logger');
const { criarAutenticacao } = require('./auth');

const SEGREDO = 'segredo-de-teste-com-mais-de-32-caracteres!!';

function criarPrismaFalso() {
  const usuarios = [];
  let seq = 0;
  return {
    usuarios,
    $queryRaw: async () => [{ ok: 1 }],
    usuario: {
      create: async ({ data }) => {
        if (usuarios.some((u) => u.email === data.email)) {
          const e = new Error('duplicado');
          e.code = 'P2002';
          throw e;
        }
        const u = { id: ++seq, criadoEm: new Date(), ...data };
        usuarios.push(u);
        return u;
      },
      findUnique: async ({ where }) => usuarios.find((u) => u.email === where.email) ?? null
    },
    jogador: {
      findMany: async () => [{ id: 1, nome: 'Ana', posicao: 'Volante', presente: true, nota: 3 }],
      create: async ({ data }) => ({ id: 2, presente: true, nota: 3, ...data }),
      update: async ({ where, data }) => ({ id: where.id, nome: 'Ana', posicao: 'Volante', presente: true, nota: 3, ...data }),
      updateMany: async () => ({ count: 4 }),
      delete: async () => ({})
    },
    partida: {
      findMany: async () => [],
      create: async ({ data }) => ({ id: 1, data: new Date(), status: 'Agendada', ...data })
    },
    pagamento: {
      findMany: async () => [],
      create: async ({ data }) => ({ id: 1, ...data })
    },
    estatistica: {
      create: async ({ data }) => ({ id: 1, ...data }),
      groupBy: async () => []
    }
  };
}

function criarAppDeTeste({ config = {}, prisma = criarPrismaFalso(), env = {} } = {}) {
  const cfg = { ...carregarConfig({ JWT_SECRET: SEGREDO, CADASTRO_ABERTO: 'true', ...env }), ...config };
  const logs = [];
  const logger = criarLogger((linha) => logs.push(JSON.parse(linha)));
  const app = criarApp({ config: cfg, prisma, logger });
  const auth = criarAutenticacao(cfg);
  const token = auth.gerarToken({ id: 1, nome: 'Teste' });
  return { app, prisma, logs, config: cfg, token, auth };
}

// Tokens inválidos para os testes de acesso indevido
function tokenAssinadoPorOutroSegredo() {
  return jwt.sign({ nome: 'Intruso' }, 'outro-segredo-completamente-diferente-123456', { subject: '1' });
}
function tokenVencido() {
  return jwt.sign({ nome: 'Teste', exp: Math.floor(Date.now() / 1000) - 60 }, SEGREDO, { subject: '1' });
}
function tokenSemAssinatura() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: '1', nome: 'Teste' })}.`;
}

module.exports = {
  SEGREDO, criarPrismaFalso, criarAppDeTeste,
  tokenAssinadoPorOutroSegredo, tokenVencido, tokenSemAssinatura
};
