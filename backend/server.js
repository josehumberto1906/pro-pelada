// Ponto de entrada: lê a configuração, liga o banco e sobe o servidor.
// Toda a lógica da API está em src/ (app.js, features/ e shared/).
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { carregarConfig } = require('./src/config');
const { criarLogger } = require('./src/shared/logger');
const { criarApp } = require('./src/app');

const logger = criarLogger();

let config;
try {
  config = carregarConfig();
} catch (e) {
  logger.erro('configuração inválida', { motivo: e.message });
  process.exit(1);
}

const prisma = new PrismaClient();
const app = criarApp({ config, prisma, logger });

const servidor = app.listen(config.porta, () => {
  logger.info('servidor iniciado', { porta: config.porta, cadastroAberto: config.cadastroAberto });
});

// Timeouts: evitam conexões lentas ou penduradas consumindo o servidor
servidor.headersTimeout = 16000;
servidor.requestTimeout = 15000;
servidor.keepAliveTimeout = 5000;

// Desligamento limpo (docker stop, nova publicação, rollback)
function encerrar(sinal) {
  logger.info('encerrando', { sinal });
  servidor.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => encerrar('SIGTERM'));
process.on('SIGINT', () => encerrar('SIGINT'));
