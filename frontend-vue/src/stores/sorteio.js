// Estado do sorteio da noite. Fica salvo no navegador para sobreviver a um F5.
import { reactive, watch } from 'vue';

const CHAVE = 'pelada-estado';
const padrao = () => ({ jogadoresPorTime: 6, goleiros: [], emQuadra: [], filaEspera: [] });

function carregar() {
  try {
    return { ...padrao(), ...(JSON.parse(localStorage.getItem(CHAVE)) || {}) };
  } catch {
    return padrao();
  }
}

export const estado = reactive(carregar());

watch(estado, () => {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* sem storage */ }
}, { deep: true });

export const aplicar = (parcial) => Object.assign(estado, parcial);
export const limpar = () => Object.assign(estado, { goleiros: [], emQuadra: [], filaEspera: [] });

export function removerJogadorDoEstado(id) {
  estado.emQuadra = estado.emQuadra.map((time) => time.filter((j) => j.id !== id));
  estado.filaEspera = estado.filaEspera.filter((j) => j.id !== id);
  estado.goleiros = estado.goleiros.filter((j) => j.id !== id);
}
