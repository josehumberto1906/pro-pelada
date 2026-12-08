const { Router } = require('express');
const { envolver } = require('../../shared/middlewares');
const { validar } = require('../../shared/validar');
const { corpo } = require('./schema');
const { executar } = require('./handler');

function criarRota(deps) {
  const r = Router();
  r.post('/login', validar(corpo), envolver(async (req, res) => {
    res.json(await executar(deps, req.dados));
  }));
  return r;
}
module.exports = { criarRota };
