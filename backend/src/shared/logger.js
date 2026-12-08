// Logs estruturados: uma linha JSON por evento, fácil de filtrar e buscar.
// Regra: nunca registrar senhas, tokens nem corpos de requisição.
function criarLogger(saida = (linha) => process.stdout.write(linha + '\n')) {
  const registrar = (nivel, msg, extra = {}) =>
    saida(JSON.stringify({ t: new Date().toISOString(), nivel, msg, ...extra }));
  return {
    info: (msg, extra) => registrar('info', msg, extra),
    aviso: (msg, extra) => registrar('aviso', msg, extra),
    erro: (msg, extra) => registrar('erro', msg, extra)
  };
}

module.exports = { criarLogger };
