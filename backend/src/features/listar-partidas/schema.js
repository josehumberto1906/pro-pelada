const { z } = require('zod');

const query = z.object({
  limite: z.coerce.number().int().min(1).max(500).default(100),
  pagina: z.coerce.number().int().min(1).max(10000).default(1)
});

module.exports = { query };
