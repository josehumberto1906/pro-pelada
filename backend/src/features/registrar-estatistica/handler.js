async function executar({ prisma }, dados) {
  return prisma.estatistica.create({ data: dados });
}
module.exports = { executar };
