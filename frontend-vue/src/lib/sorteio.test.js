import { describe, it, expect } from 'vitest';
import {
  separarElenco, embaralhar, mediaEstrelas, equilibrarPorEstrelas, sortear, registrarVitoria
} from './sorteio';

// jogador de teste
const jog = (id, nota = 3, posicao = 'Volante', presente = true) => ({ id, nome: `J${id}`, posicao, nota, presente });
const ids = (lista) => lista.map((j) => j.id).sort((a, b) => a - b);

describe('separarElenco', () => {
  it('separa goleiros e jogadores de linha', () => {
    const { goleiros, linha } = separarElenco([jog(1, 3, 'Goleiro'), jog(2), jog(3, 3, 'Atacante')]);
    expect(ids(goleiros)).toEqual([1]);
    expect(ids(linha)).toEqual([2, 3]);
  });
});

describe('embaralhar', () => {
  it('mantém os mesmos elementos e não altera a lista original', () => {
    const original = [1, 2, 3, 4, 5];
    const r = embaralhar(original);
    expect([...r].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(original).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('equilibrarPorEstrelas', () => {
  it('quando cada dupla tem a mesma nota, os dois times somam igual', () => {
    const lista = [5, 5, 4, 4, 3, 3, 2, 2].map((n, i) => jog(i + 1, n));
    const [A, B] = equilibrarPorEstrelas(lista);
    const soma = (t) => t.reduce((s, j) => s + j.nota, 0);
    expect(soma(A)).toBe(soma(B));
  });

  it('usa todos os jogadores uma única vez', () => {
    const lista = [5, 1, 4, 2, 3, 3, 5, 1].map((n, i) => jog(i + 1, n));
    const [A, B] = equilibrarPorEstrelas(lista);
    expect(A).toHaveLength(4);
    expect(B).toHaveLength(4);
    expect(ids([...A, ...B])).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('sortear', () => {
  it('exige pelo menos 2 x tamanho jogadores de linha presentes', () => {
    const elenco = Array.from({ length: 7 }, (_, i) => jog(i + 1));
    expect(sortear(elenco, 4).erro).toMatch(/pelo menos 8/);
  });

  it('ignora quem está ausente e separa os goleiros', () => {
    const elenco = [
      ...Array.from({ length: 9 }, (_, i) => jog(i + 1)),
      jog(10, 3, 'Volante', false),
      jog(11, 3, 'Goleiro')
    ];
    const r = sortear(elenco, 4);
    const emJogo = [...r.emQuadra[0], ...r.emQuadra[1], ...r.filaEspera];
    expect(emJogo).toHaveLength(9);
    expect(emJogo.some((j) => j.id === 10)).toBe(false);
    expect(ids(r.goleiros)).toEqual([11]);
    expect(r.filaEspera).toHaveLength(1);
  });
});

describe('registrarVitoria', () => {
  const montar = (fila) => ({
    emQuadra: [[jog(1), jog(2)], [jog(3), jog(4)]],
    filaEspera: fila
  });

  it('avisa quando não há fila', () => {
    expect(registrarVitoria(montar([]), 0, 2).aviso).toBeTruthy();
  });

  it('com fila completa, entram os primeiros e o perdedor vai para o fim', () => {
    const r = registrarVitoria(montar([jog(5), jog(6), jog(7)]), 0, 2);
    expect(r.emQuadra[0].map((j) => j.id)).toEqual([1, 2]); // vencedor fica
    expect(r.emQuadra[1].map((j) => j.id)).toEqual([5, 6]); // entram os primeiros da fila
    expect(r.filaEspera[0].id).toBe(7);
    expect(ids(r.filaEspera)).toEqual([3, 4, 7]); // perdedores atrás de quem esperava
  });

  it('com fila incompleta, completa o time com perdedores sorteados', () => {
    const r = registrarVitoria(montar([jog(5)]), 1, 2);
    expect(r.emQuadra[1].map((j) => j.id)).toEqual([3, 4]); // vencedor (lado B) fica
    expect(r.emQuadra[0]).toHaveLength(2);
    expect(r.emQuadra[0].some((j) => j.id === 5)).toBe(true);
    const todos = [...r.emQuadra[0], ...r.emQuadra[1], ...r.filaEspera];
    expect(ids(todos)).toEqual([1, 2, 3, 4, 5]); // ninguém some nem se repete
  });

  it('pede o sorteio quando ainda não há times', () => {
    expect(registrarVitoria({ emQuadra: [], filaEspera: [] }, 0, 2).erro).toBeTruthy();
  });
});

describe('mediaEstrelas', () => {
  it('calcula a média com uma casa e trata time vazio', () => {
    expect(mediaEstrelas([jog(1, 5), jog(2, 4)])).toBe('4.5');
    expect(mediaEstrelas([])).toBe('0.0');
  });
});
