const { z } = require('zod');
const { STATUS_PARTIDA } = require('../../shared/dominio');

const corpo = z.object({
  custoTotal: z.coerce.number({ invalid_type_error: 'Custo total inválido' }).positive('O custo deve ser maior que zero').max(100000, 'Custo alto demais'),
  status: z.enum(STATUS_PARTIDA, { errorMap: () => ({ message: 'Status inválido' }) }).optional()
}).strict();

module.exports = { corpo };
