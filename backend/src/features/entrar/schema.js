const { z } = require('zod');

const corpo = z.object({
  email: z.string({ required_error: 'Informe o e-mail' }).trim().toLowerCase().min(1, 'Informe o e-mail').max(120),
  senha: z.string({ required_error: 'Informe a senha' }).min(1, 'Informe a senha').max(72)
}).strict();

module.exports = { corpo };
