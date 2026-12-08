const { Router } = require('express');
const { envolver } = require('../../shared/middlewares');
const { executar } = require('./handler');

function criarRota(deps) {
  const r = Router();
  r.get('/', envolver(async (req, res) => {
    res.json(await executar(deps));
  }));
  return r;
}
module.exports = { criarRota };
