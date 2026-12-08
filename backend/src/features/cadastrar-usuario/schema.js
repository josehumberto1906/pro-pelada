const { z } = require('zod');

const corpo = z.object({
  nome: z.string({ required_error: 'Informe o nome' }).trim().min(2, 'Informe o nome').max(80, 'Nome muito longo'),
  email: z.string({ required_error: 'Informe o e-mail' }).trim().toLowerCase().email('E-mail inválido').max(120, 'E-mail muito longo'),
  // bcrypt só considera os 72 primeiros bytes; por isso o teto
  senha: z.string({ required_error: 'Informe a senha' }).min(8, 'A senha deve ter pelo menos 8 caracteres').max(72, 'A senha deve ter no máximo 72 caracteres')
}).strict();

module.exports = { corpo };
