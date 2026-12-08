const { z } = require('zod');

const contagem = (nome) =>
  z.coerce.number({ invalid_type_error: `${nome} inválido` }).int(`${nome} deve ser inteiro`).min(0, `${nome} não pode ser negativo`).max(99, `${nome} alto demais`).default(0);

const corpo = z.object({
  jogadorId: z.coerce.number({ invalid_type_error: 'Jogador inválido' }).int().positive('Jogador inválido'),
  partidaId: z.coerce.number({ invalid_type_error: 'Partida inválida' }).int().positive('Partida inválida'),
  gols: contagem('Gols'),
  assistencias: contagem('Assistências'),
  cartoesAmarelos: contagem('Cartões amarelos'),
  cartaoVermelho: z.boolean({ invalid_type_error: 'cartaoVermelho deve ser verdadeiro ou falso' }).default(false)
}).strict();

module.exports = { corpo };
