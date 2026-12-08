// Lê e valida as variáveis de ambiente na partida: se algo essencial estiver
// errado, a API se recusa a iniciar em vez de rodar de forma insegura.
function carregarConfig(env = process.env) {
  const problemas = [];

  const jwtSecret = env.JWT_SECRET || '';
  if (jwtSecret.length < 32) {
    problemas.push('JWT_SECRET deve ter pelo menos 32 caracteres');
  }

  if (problemas.length) throw new Error(problemas.join('; '));

  return {
    porta: Number(env.PORT) || 3000,
    jwtSecret,
    jwtExpira: env.JWT_EXPIRES_IN || '12h',
    // seguro por padrão: o cadastro só abre se a variável for exatamente "true"
    cadastroAberto: env.CADASTRO_ABERTO === 'true',
    // quantos proxies (nginx) existem na frente da API, para ler o IP real do cliente
    confiarProxy: env.TRUST_PROXY !== undefined ? Number(env.TRUST_PROXY) : 1,
    limiteGeral: Number(env.LIMITE_GERAL) || 300,        // requisições por janela e por IP
    janelaGeralMs: 15 * 60 * 1000,
    limiteLogin: Number(env.LIMITE_LOGIN) || 10,         // tentativas FALHAS por janela e por IP
    janelaLoginMs: 15 * 60 * 1000,
    limitePayload: env.LIMITE_PAYLOAD || '10kb'
  };
}

module.exports = { carregarConfig };
