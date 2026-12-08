const bcrypt = require('bcryptjs');
const { ErroApi } = require('../../shared/erros');

async function executar({ prisma, config, auth }, { nome, email, senha }) {
  if (!config.cadastroAberto) {
    throw new ErroApi(403, 'O cadastro de novas contas está fechado.');
  }
  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const usuario = await prisma.usuario.create({ data: { nome, email, senhaHash } });
    return {
      token: auth.gerarToken(usuario),
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
    };
  } catch (e) {
    if (e.code === 'P2002') throw new ErroApi(409, 'Este e-mail já está cadastrado');
    throw e;
  }
}
module.exports = { executar };
