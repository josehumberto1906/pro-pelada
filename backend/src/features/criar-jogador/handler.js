async function executar({ prisma }, { nome, posicao }) {
  return prisma.jogador.create({ data: { nome, posicao } });
}
module.exports = { executar };
