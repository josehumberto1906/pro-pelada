async function executar({ prisma }, { id }) {
  await prisma.jogador.delete({ where: { id } }); // pagamentos e estatísticas saem junto (cascade)
  return { mensagem: 'Jogador removido' };
}
module.exports = { executar };
