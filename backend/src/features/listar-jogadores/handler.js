async function executar({ prisma }, { limite, pagina }) {
  return prisma.jogador.findMany({
    orderBy: { nome: 'asc' },
    take: limite,
    skip: (pagina - 1) * limite
  });
}
module.exports = { executar };
