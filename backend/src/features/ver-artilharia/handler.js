async function executar({ prisma }) {
  const ranking = await prisma.estatistica.groupBy({
    by: ['jogadorId'],
    _sum: { gols: true, assistencias: true },
    orderBy: { _sum: { gols: 'desc' } },
    take: 10
  });
  const jogadores = await prisma.jogador.findMany({
    where: { id: { in: ranking.map((r) => r.jogadorId) } }
  });
  const nomes = new Map(jogadores.map((j) => [j.id, j.nome]));
  return ranking.map((r) => ({
    jogadorId: r.jogadorId,
    nome: nomes.get(r.jogadorId),
    gols: r._sum.gols || 0,
    assistencias: r._sum.assistencias || 0
  }));
}
module.exports = { executar };
