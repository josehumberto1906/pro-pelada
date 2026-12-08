const { ErroApi } = require('./erros');

// Valida body, params ou query com um schema Zod. Em caso de falha responde 400
// com a lista de campos inválidos; em caso de sucesso deixa os dados limpos em req.dados.
const validar = (schema, origem = 'body') => (req, res, next) => {
  const resultado = schema.safeParse(req[origem]);
  if (!resultado.success) {
    const detalhes = resultado.error.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message }));
    return next(new ErroApi(400, 'Dados inválidos', detalhes));
  }
  req.dados = { ...(req.dados || {}), ...resultado.data };
  next();
};

module.exports = { validar };
