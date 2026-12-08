const express = require('express');
const helmet = require('helmet');
const { criarAutenticacao } = require('./shared/auth');
const { criarLimitadores } = require('./shared/limites');
const { identificarRequisicao, registrarAcessos } = require('./shared/middlewares');
const { rotaNaoEncontrada, tratadorDeErros } = require('./shared/erros');

const health = require('./features/health/route');
const cadastrarUsuario = require('./features/cadastrar-usuario/route');
const entrar = require('./features/entrar/route');
const verPerfil = require('./features/ver-perfil/route');
const listarJogadores = require('./features/listar-jogadores/route');
const criarJogador = require('./features/criar-jogador/route');
const atualizarJogador = require('./features/atualizar-jogador/route');
const atualizarPresencaTodos = require('./features/atualizar-presenca-todos/route');
const removerJogador = require('./features/remover-jogador/route');
const listarPartidas = require('./features/listar-partidas/route');
const criarPartida = require('./features/criar-partida/route');
const listarPagamentos = require('./features/listar-pagamentos/route');
const registrarPagamento = require('./features/registrar-pagamento/route');
const registrarEstatistica = require('./features/registrar-estatistica/route');
const verArtilharia = require('./features/ver-artilharia/route');

// Monta a aplicação com tudo injetado (config, banco e log): assim os testes
// usam um banco falso, sem precisar de PostgreSQL.
function criarApp({ config, prisma, logger }) {
  const auth = criarAutenticacao(config);
  const limites = criarLimitadores(config);
  const deps = { config, prisma, logger, auth };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.confiarProxy);

  app.use(identificarRequisicao);
  app.use(registrarAcessos(logger));
  app.use(helmet());
  app.use(express.json({ limit: config.limitePayload }));

  // Pública, sem limite (é chamada pelo health check do Docker)
  app.use(health.criarRota(deps));

  app.use('/api', limites.geral);

  // Públicas, com limite extra contra força bruta
  app.use('/api/auth', limites.login, cadastrarUsuario.criarRota(deps), entrar.criarRota(deps));

  // Daqui para baixo, tudo exige login
  app.use('/api', auth.exigirLogin);
  app.use('/api/auth', verPerfil.criarRota(deps));

  app.use('/api/jogadores', listarJogadores.criarRota(deps));
  app.use('/api/jogadores', criarJogador.criarRota(deps));
  app.use('/api/jogadores', atualizarPresencaTodos.criarRota(deps));
  app.use('/api/jogadores', atualizarJogador.criarRota(deps));
  app.use('/api/jogadores', removerJogador.criarRota(deps));

  app.use('/api/partidas', listarPartidas.criarRota(deps));
  app.use('/api/partidas', criarPartida.criarRota(deps));

  app.use('/api/pagamentos', listarPagamentos.criarRota(deps));
  app.use('/api/pagamentos', registrarPagamento.criarRota(deps));

  app.use('/api/estatisticas', registrarEstatistica.criarRota(deps));
  app.use('/api/artilharia', verArtilharia.criarRota(deps));

  app.use('/api', rotaNaoEncontrada);
  app.use(tratadorDeErros(logger));
  return app;
}

module.exports = { criarApp };
