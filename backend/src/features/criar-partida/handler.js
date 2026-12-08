async function executar({ prisma }, dados) {
  return prisma.partida.create({ data: dados });
}
module.exports = { executar };
