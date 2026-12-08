const { z } = require('zod');
const { METODOS_PAGAMENTO, STATUS_PAGAMENTO } = require('../../shared/dominio');

const corpo = z.object({
  jogadorId: z.coerce.number({ invalid_type_error: 'Jogador inválido' }).int().positive('Jogador inválido'),
  partidaId: z.coerce.number({ invalid_type_error: 'Partida inválida' }).int().positive('Partida inválida'),
  valor: z.coerce.number({ invalid_type_error: 'Valor inválido' }).positive('O valor deve ser maior que zero').max(100000, 'Valor alto demais'),
  metodo: z.enum(METODOS_PAGAMENTO, { errorMap: () => ({ message: 'Método inválido' }) }),
  status: z.enum(STATUS_PAGAMENTO, { errorMap: () => ({ message: 'Status inválido' }) }).default('Pendente')
}).strict();

module.exports = { corpo };
