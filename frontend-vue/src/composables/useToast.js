// Avisos rápidos (sucesso, erro, informação) que somem sozinhos
import { reactive } from 'vue';

export const toasts = reactive([]);
let sequencia = 0;

export function avisar(tipo, texto, ms = 4000) {
  const id = ++sequencia;
  toasts.push({ id, tipo, texto });
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id);
    if (i >= 0) toasts.splice(i, 1);
  }, ms);
}

export const sucesso = (texto) => avisar('sucesso', texto);
export const erro = (texto) => avisar('erro', texto, 6000);
export const info = (texto) => avisar('info', texto);
