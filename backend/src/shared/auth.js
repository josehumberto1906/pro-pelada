const jwt = require('jsonwebtoken');
const { ErroApi } = require('./erros');

function criarAutenticacao({ jwtSecret, jwtExpira }) {
  // O algoritmo é fixado nas duas pontas: um token "alg: none" ou assinado por
  // outro algoritmo é recusado.
  const gerarToken = (usuario) =>
    jwt.sign({ nome: usuario.nome }, jwtSecret, {
      subject: String(usuario.id),
      expiresIn: jwtExpira,
      algorithm: 'HS256'
    });

  function exigirLogin(req, res, next) {
    const cabecalho = req.headers.authorization || '';
    const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
    if (!token) return next(new ErroApi(401, 'Faça login para continuar'));
    try {
      const dados = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      req.usuario = { id: Number(dados.sub), nome: dados.nome };
      next();
    } catch {
      next(new ErroApi(401, 'Sessão expirada. Entre novamente.'));
    }
  }

  return { gerarToken, exigirLogin };
}

module.exports = { criarAutenticacao };
