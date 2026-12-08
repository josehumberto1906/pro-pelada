async function executar({ prisma }, { limite, pagina }) {
  return prisma.partida.findMany({
    orderBy: { data: 'desc' },
    take: limite,
    skip: (pagina - 1) * limite
  });
}
module.exports = { executar };
