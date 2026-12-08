// Dados de quem está logado (vêm do token já verificado)
function executar(deps, usuario) {
  return { id: usuario.id, nome: usuario.nome };
}
module.exports = { executar };
