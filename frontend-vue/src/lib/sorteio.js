// Lógica pura do sorteio e da rotação (sem Vue, sem rede): fácil de testar.
// O parâmetro "aleatorio" permite trocar Math.random nos testes.

export const POSICOES = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meio-Campo', 'Atacante'];

export function separarElenco(elenco) {
  return {
    goleiros: elenco.filter((j) => j.posicao === 'Goleiro'),
    linha: elenco.filter((j) => j.posicao !== 'Goleiro')
  };
}

// Fisher-Yates
export function embaralhar(lista, aleatorio = Math.random) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

export const notaDe = (j) => j.nota ?? 3;

export function mediaEstrelas(time) {
  if (!time.length) return '0.0';
  return (time.reduce((soma, j) => soma + notaDe(j), 0) / time.length).toFixed(1);
}

// Ordena por estrelas, forma duplas (os dois melhores, os dois seguintes...)
// e sorteia, em cada dupla, quem vai para o Time A e quem vai para o Time B.
export function equilibrarPorEstrelas(jogadores, aleatorio = Math.random) {
  const ordenados = embaralhar(jogadores, aleatorio) // o embaralhamento desempata notas iguais
    .sort((a, b) => notaDe(b) - notaDe(a));
  const A = [];
  const B = [];
  for (let i = 0; i < ordenados.length; i += 2) {
    const dupla = [ordenados[i], ordenados[i + 1]].filter(Boolean);
    if (aleatorio() < 0.5) dupla.reverse();
    A.push(dupla[0]);
    if (dupla[1]) B.push(dupla[1]);
  }
  return [A, B];
}

// Sorteio inicial: só presentes; o acaso decide quem joga e quem espera,
// e as estrelas equilibram os dois times que entram em quadra.
export function sortear(elenco, tamanho, aleatorio = Math.random) {
  const { goleiros, linha } = separarElenco(elenco.filter((j) => j.presente));
  if (linha.length < tamanho * 2) {
    return { erro: `Precisa de pelo menos ${tamanho * 2} jogadores de linha presentes para fechar os dois times.` };
  }
  const embaralhada = embaralhar(linha, aleatorio);
  return {
    emQuadra: equilibrarPorEstrelas(embaralhada.slice(0, tamanho * 2), aleatorio),
    filaEspera: embaralhada.slice(tamanho * 2),
    goleiros
  };
}

// Quem perde sai; entram os primeiros da fila; perdedores vão para o fim da fila.
// Se a fila tem menos jogadores que um time, completa com perdedores sorteados.
export function registrarVitoria(estado, idxVencedor, tamanho, aleatorio = Math.random) {
  if (estado.emQuadra.length < 2) return { erro: 'Faça o sorteio primeiro.' };
  if (estado.filaEspera.length === 0) {
    return { aviso: 'Ninguém está esperando: os mesmos times continuam em quadra.' };
  }

  const perdedor = estado.emQuadra[1 - idxVencedor];
  let novoTime;
  let novaFila;
  if (estado.filaEspera.length >= tamanho) {
    novoTime = estado.filaEspera.slice(0, tamanho);
    novaFila = estado.filaEspera.slice(tamanho).concat(embaralhar(perdedor, aleatorio));
  } else {
    const carencia = tamanho - estado.filaEspera.length;
    const sorteados = embaralhar(perdedor, aleatorio);
    novoTime = estado.filaEspera.concat(sorteados.slice(0, carencia));
    novaFila = sorteados.slice(carencia);
  }

  const emQuadra = [...estado.emQuadra];
  emQuadra[1 - idxVencedor] = novoTime;
  return { emQuadra, filaEspera: novaFila };
}
