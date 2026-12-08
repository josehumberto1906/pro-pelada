const crypto = require('node:crypto');

// Cada requisição ganha um identificador, devolvido no cabeçalho X-Request-Id
// e presente em todos os logs dela (ajuda a investigar um erro específico).
function identificarRequisicao(req, res, next) {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
}

// Uma linha de log por requisição (sem corpo, sem cabeçalhos, sem query string)
function registrarAcessos(logger) {
  return (req, res, next) => {
    const inicio = process.hrtime.bigint();
    res.on('finish', () => {
      if (req.path === '/health' || req.path === '/api/health') return; // não polui os logs
      logger.info('requisicao', {
        id: req.id,
        metodo: req.method,
        caminho: req.path,
        status: res.statusCode,
        ms: Math.round(Number(process.hrtime.bigint() - inicio) / 1e5) / 10,
        usuario: req.usuario?.id
      });
    });
    next();
  };
}

// Repassa erros de funções assíncronas para o tratador central
const envolver = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { identificarRequisicao, registrarAcessos, envolver };
