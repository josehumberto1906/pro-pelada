const { z } = require('zod');

const params = z.object({ id: z.coerce.number().int().positive('ID inválido') });

const corpo = z.object({
  presente: z.boolean({ invalid_type_error: 'presente deve ser verdadeiro ou falso' }).optional(),
  nota: z.number({ invalid_type_error: 'A nota deve ser um número' }).int('A nota deve ser inteira').min(1, 'A nota deve ser de 1 a 5').max(5, 'A nota deve ser de 1 a 5').optional()
}).strict().refine((d) => d.presente !== undefined || d.nota !== undefined, {
  message: 'Informe presente e/ou nota'
});

module.exports = { params, corpo };
