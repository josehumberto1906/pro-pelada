async function executar({ prisma }, { presente }) {
  const resultado = await prisma.jogador.updateMany({ data: { presente } });
  return { atualizados: resultado.count };
}
module.exports = { executar };
