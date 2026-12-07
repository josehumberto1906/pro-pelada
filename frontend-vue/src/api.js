// Cliente da API com fetch nativo. Leva o token em todas as chamadas
// e traduz qualquer falha em um ApiError com mensagem pronta para o usuário.
const BASE = import.meta.env.VITE_API_URL || '/api';
const CHAVE_TOKEN = 'pelada-token';

export const getToken = () => { try { return localStorage.getItem(CHAVE_TOKEN); } catch { return null; } };
export const setToken = (t) => { try { localStorage.setItem(CHAVE_TOKEN, t); } catch { /* sem storage */ } };
export const limparToken = () => { try { localStorage.removeItem(CHAVE_TOKEN); } catch { /* sem storage */ } };

// Chamado quando a API diz que a sessão expirou (definido no main.js)
let aoExpirar = () => {};
export const definirAoExpirar = (fn) => { aoExpirar = fn; };

export class ApiError extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

async function requisicao(metodo, caminho, corpo) {
  const headers = {};
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined
    });
  } catch {
    throw new ApiError('Sem conexão com o servidor. Verifique a rede e tente de novo.', 0);
  }

  let dados = null;
  try { dados = await resposta.json(); } catch { /* resposta sem corpo */ }

  if (!resposta.ok) {
    if (resposta.status === 401 && token) aoExpirar();
    throw new ApiError(dados?.erro || 'Algo deu errado. Tente de novo.', resposta.status);
  }
  return dados;
}

export const api = {
  get: (caminho) => requisicao('GET', caminho),
  post: (caminho, dados) => requisicao('POST', caminho, dados),
  patch: (caminho, dados) => requisicao('PATCH', caminho, dados),
  delete: (caminho) => requisicao('DELETE', caminho)
};
