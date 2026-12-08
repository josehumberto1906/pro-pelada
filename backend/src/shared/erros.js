// Erros da API e tratador central: o cliente só recebe mensagens seguras;
// os detalhes técnicos (pilha, códigos do banco) ficam apenas nos logs.
class ErroApi extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

function tratadorDeErros(logger) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);

    let status = 500;
    let corpo = { erro: 'Erro interno. Tente novamente em instantes.' };

    if (err instanceof ErroApi) {
      status = err.status;
      corpo = { erro: err.message };
      if (err.detalhes) corpo.detalhes = err.detalhes;
    } else if (err.type === 'entity.parse.failed') {
      status = 400;
      corpo = { erro: 'JSON inválido' };
    } else if (err.type === 'entity.too.large') {
      status = 413;
      corpo = { erro: 'Requisição grande demais' };
    } else if (err.code === 'P2025') {
      status = 404;
      corpo = { erro: 'Registro não encontrado' };
    } else if (err.code === 'P2003') {
      status = 400;
      corpo = { erro: 'Jogador ou partida inexistente' };
    } else if (err.code === 'P2002') {
      status = 409;
      corpo = { erro: 'Já existe um registro com esses dados' };
    }

    if (status >= 500) {
      logger.erro('falha não tratada', {
        id: req.id, caminho: req.path, erro: err.message, codigo: err.code, pilha: err.stack
      });
    }
    res.status(status).json(corpo);
  };
}

module.exports = { ErroApi, rotaNaoEncontrada, tratadorDeErros };
