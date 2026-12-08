// Confere se a API consegue falar com o banco
async function executar({ prisma }) {
  await prisma.$queryRaw`SELECT 1`;
  return { status: 'ok' };
}
module.exports = { executar };
