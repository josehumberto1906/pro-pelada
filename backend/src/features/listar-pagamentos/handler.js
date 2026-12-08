async function executar({ prisma }, { limite, pagina }) {
  return prisma.pagamento.findMany({
    include: { jogador: true, partida: true },
    orderBy: { id: 'desc' },
    take: limite,
    skip: (pagina - 1) * limite
  });
}
module.exports = { executar };
