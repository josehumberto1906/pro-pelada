async function executar({ prisma }, dados) {
  return prisma.pagamento.create({ data: dados });
}
module.exports = { executar };
