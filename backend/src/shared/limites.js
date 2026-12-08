const rateLimit = require('express-rate-limit');

// Limites contra abuso e força bruta, por IP (o IP real vem do nginx via "trust proxy")
function criarLimitadores(config) {
  const base = { standardHeaders: 'draft-7', legacyHeaders: false };
  return {
    geral: rateLimit({
      ...base,
      windowMs: config.janelaGeralMs,
      limit: config.limiteGeral,
      message: { erro: 'Muitas requisições. Aguarde um pouco e tente de novo.' }
    }),
    // Só conta tentativas que falharam (senha errada, e-mail repetido...)
    login: rateLimit({
      ...base,
      windowMs: config.janelaLoginMs,
      limit: config.limiteLogin,
      skipSuccessfulRequests: true,
      message: { erro: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' }
    })
  };
}

module.exports = { criarLimitadores };
