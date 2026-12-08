const { z } = require('zod');

// Paginação opcional: sem parâmetros, devolve até 200 jogadores (teto de 500)
const query = z.object({
  limite: z.coerce.number().int().min(1).max(500).default(200),
  pagina: z.coerce.number().int().min(1).max(10000).default(1)
});

module.exports = { query };
