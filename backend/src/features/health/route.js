const { Router } = require('express');
const { executar } = require('./handler');

function criarRota(deps) {
  const r = Router();
  r.get(['/health', '/api/health'], async (req, res) => {
    try {
      res.json(await executar(deps));
    } catch {
      res.status(503).json({ status: 'erro' }); // sem detalhes do problema
    }
  });
  return r;
}
module.exports = { criarRota };
