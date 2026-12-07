import { ref, computed } from 'vue';
import { api, getToken, setToken, limparToken } from './api';

const token = ref(getToken());
export const logado = computed(() => !!token.value);

export async function entrar(email, senha) {
  const dados = await api.post('/auth/login', { email, senha });
  setToken(dados.token);
  token.value = dados.token;
}

export async function cadastrar(nome, email, senha) {
  const dados = await api.post('/auth/cadastro', { nome, email, senha });
  setToken(dados.token);
  token.value = dados.token;
}

export function sair() {
  limparToken();
  token.value = null;
}
