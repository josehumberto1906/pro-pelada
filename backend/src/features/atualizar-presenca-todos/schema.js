const { z } = require('zod');

const corpo = z.object({
  presente: z.boolean({ required_error: 'Informe presente', invalid_type_error: 'presente deve ser verdadeiro ou falso' })
}).strict();

module.exports = { corpo };
