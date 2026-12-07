// Pergunta de confirmação: const ok = await confirmar({ titulo, texto })
import { reactive } from 'vue';

export const dialogo = reactive({
  aberto: false,
  titulo: '',
  texto: '',
  confirmarTexto: 'Confirmar',
  resolver: null
});

export function confirmar({ titulo, texto, confirmarTexto = 'Confirmar' }) {
  return new Promise((resolve) => {
    Object.assign(dialogo, { aberto: true, titulo, texto, confirmarTexto, resolver: resolve });
  });
}

export function responder(ok) {
  dialogo.aberto = false;
  dialogo.resolver?.(ok);
  dialogo.resolver = null;
}
