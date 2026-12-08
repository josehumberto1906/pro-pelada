async function executar({ prisma }, { id, ...campos }) {
  return prisma.jogador.update({ where: { id }, data: campos });
}
module.exports = { executar };
