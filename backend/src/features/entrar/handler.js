const bcrypt = require('bcryptjs');
const { ErroApi } = require('../../shared/erros');

// Usado quando o e-mail não existe: gasta o mesmo tempo que uma senha errada,
// para que a demora da resposta não revele quais e-mails estão cadastrados.
const HASH_FALSO = bcrypt.hashSync('senha-falsa-para-igualar-o-tempo', 10);

async function executar({ prisma, auth }, { email, senha }) {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  const confere = await bcrypt.compare(senha, usuario ? usuario.senhaHash : HASH_FALSO);
  if (!usuario || !confere) {
    // mesma mensagem nos dois casos: não diz se foi o e-mail ou a senha
    throw new ErroApi(401, 'E-mail ou senha incorretos');
  }
  return {
    token: auth.gerarToken(usuario),
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
  };
}
module.exports = { executar };
