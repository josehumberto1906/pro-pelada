const { z } = require('zod');
const { POSICOES } = require('../../shared/dominio');

const corpo = z.object({
  nome: z.string({ required_error: 'Nome é obrigatório' }).trim().min(2, 'Nome é obrigatório').max(60, 'Nome muito longo'),
  posicao: z.enum(POSICOES, { errorMap: () => ({ message: 'Posição inválida' }) })
}).strict();

module.exports = { corpo };
