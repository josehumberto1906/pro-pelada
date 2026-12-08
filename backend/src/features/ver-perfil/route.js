const { Router } = require('express');
const { executar } = require('./handler');

function criarRota(deps) {
  const r = Router();
  r.get('/me', (req, res) => res.json(executar(deps, req.usuario)));
  return r;
}
module.exports = { criarRota };
