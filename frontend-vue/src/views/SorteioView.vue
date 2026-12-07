<script setup>
import { ref, computed, onMounted } from 'vue';
import { api } from '../api';
import { sucesso, erro, info } from '../composables/useToast';
import { confirmar } from '../composables/useConfirm';
import { estado, aplicar, limpar, removerJogadorDoEstado } from '../stores/sorteio';
import { sortear, registrarVitoria } from '../lib/sorteio';
import PlayerForm from '../components/PlayerForm.vue';
import PlayersTable from '../components/PlayersTable.vue';
import StateMessage from '../components/StateMessage.vue';
import TeamCard from '../components/TeamCard.vue';

const jogadores = ref([]);
const status = ref('carregando'); // carregando | ok | vazio | erro
const mensagemErro = ref('');

const tamanho = ref(estado.jogadoresPorTime);
const erroTamanho = ref('');
const sorteando = ref(false);

async function carregar() {
  status.value = 'carregando';
  try {
    jogadores.value = await api.get('/jogadores');
    status.value = jogadores.value.length ? 'ok' : 'vazio';
  } catch (e) {
    mensagemErro.value = e.message;
    status.value = 'erro';
  }
}
onMounted(carregar);

const presentes = computed(() => jogadores.value.filter((j) => j.presente).length);

// Presença e estrelas mudam na tela na hora; se a API falhar, volta ao valor anterior
async function alterarPresenca(jogador, valor) {
  jogador.presente = valor;
  try {
    await api.patch(`/jogadores/${jogador.id}`, { presente: valor });
  } catch (e) {
    jogador.presente = !valor;
    erro(e.message);
  }
}

async function alterarNota(jogador, nota) {
  const anterior = jogador.nota;
  jogador.nota = nota;
  try {
    await api.patch(`/jogadores/${jogador.id}`, { nota });
  } catch (e) {
    jogador.nota = anterior;
    erro(e.message);
  }
}

async function marcarTodos(valor) {
  try {
    await api.patch('/jogadores', { presente: valor });
    jogadores.value.forEach((j) => { j.presente = valor; });
  } catch (e) {
    erro(e.message);
  }
}

async function excluir(jogador) {
  const ok = await confirmar({
    titulo: 'Expulsar jogador?',
    texto: `${jogador.nome} vai ser removido da lista, junto com os pagamentos e estatísticas dele.`,
    confirmarTexto: 'Sim, dar cartão vermelho'
  });
  if (!ok) return;
  try {
    await api.delete(`/jogadores/${jogador.id}`);
    jogadores.value = jogadores.value.filter((j) => j.id !== jogador.id);
    removerJogadorDoEstado(jogador.id);
    if (!jogadores.value.length) status.value = 'vazio';
    sucesso(`${jogador.nome} foi removido.`);
  } catch (e) {
    erro(e.message);
  }
}

async function fazerSorteio() {
  const t = Number(tamanho.value);
  if (!Number.isInteger(t) || t < 1 || t > 11) {
    erroTamanho.value = 'Informe um número inteiro de 1 a 11.';
    return;
  }
  erroTamanho.value = '';
  sorteando.value = true;
  try {
    const lista = await api.get('/jogadores'); // dados frescos, caso outra pessoa tenha mudado algo
    jogadores.value = lista;
    const r = sortear(lista, t);
    if (r.erro) {
      erro(r.erro);
      return;
    }
    aplicar({ jogadoresPorTime: t, emQuadra: r.emQuadra, filaEspera: r.filaEspera, goleiros: r.goleiros });
    sucesso('Sorteio realizado! Quem sobrou está na fila de espera.');
  } catch (e) {
    erro(e.message);
  } finally {
    sorteando.value = false;
  }
}

function vitoria(idx) {
  const r = registrarVitoria(estado, idx, estado.jogadoresPorTime);
  if (r.erro) return erro(r.erro);
  if (r.aviso) return info(r.aviso);
  aplicar({ emQuadra: r.emQuadra, filaEspera: r.filaEspera });
  sucesso(`Time ${idx === 0 ? 'A' : 'B'} venceu! O próximo time da fila entrou em quadra.`);
}
</script>

<template>
  <h1>Sorteio de Times</h1>
  <p class="subtitulo">Gerencie os jogadores e faça o sorteio da noite.</p>

  <section class="card">
    <h2>Adicionar novo jogador</h2>
    <PlayerForm @criado="carregar" />
  </section>

  <section class="card">
    <div class="cabecalho-card">
      <h2>Presentes hoje: {{ status === 'ok' ? `${presentes} de ${jogadores.length}` : '...' }}</h2>
      <div v-if="status === 'ok'" class="acoes">
        <button type="button" class="btn btn-pequeno" @click="marcarTodos(true)">Marcar todos</button>
        <button type="button" class="btn btn-pequeno" @click="marcarTodos(false)">Desmarcar todos</button>
      </div>
    </div>
    <StateMessage v-if="status !== 'ok'" :estado="status" :mensagem="status === 'erro' ? mensagemErro : 'Nenhum jogador cadastrado.'" @tentar="carregar" />
    <PlayersTable
      v-else
      :jogadores="jogadores"
      @presenca="alterarPresenca"
      @nota="alterarNota"
      @excluir="excluir"
    />
  </section>

  <section class="card">
    <div class="cabecalho-card">
      <h2>Times da noite</h2>
      <form class="acoes" novalidate @submit.prevent="fazerSorteio">
        <div class="campo campo-curto">
          <label for="tamanho-time">Jogadores de linha por time</label>
          <input
            id="tamanho-time" v-model="tamanho" type="number" min="1" max="11" step="1"
            :aria-invalid="!!erroTamanho" :aria-describedby="erroTamanho ? 'tamanho-erro' : undefined"
          />
        </div>
        <button type="submit" class="btn btn-primario" :disabled="sorteando">
          {{ sorteando ? 'Sorteando...' : '🎲 Sortear times' }}
        </button>
        <button type="button" class="btn" @click="limpar">Limpar</button>
      </form>
    </div>
    <p v-if="erroTamanho" id="tamanho-erro" class="campo-erro">{{ erroTamanho }}</p>

    <p v-if="estado.emQuadra.length < 2" class="estado">Nenhum sorteio feito ainda.</p>
    <div v-else class="painel-times">
      <TeamCard
        v-for="(time, i) in estado.emQuadra"
        :key="i"
        :letra="i === 0 ? 'A' : 'B'"
        :time="time"
        :goleiro="estado.goleiros[i] ?? null"
        @venceu="vitoria(i)"
      />
      <section class="fila" aria-label="Fila de espera">
        <h3>⏳ Fila de espera</h3>
        <p class="fila-dica">Os {{ estado.jogadoresPorTime }} primeiros entram no próximo jogo.</p>
        <ol v-if="estado.filaEspera.length">
          <li v-for="j in estado.filaEspera" :key="j.id">
            <strong>{{ j.nome }}</strong> <em>({{ j.posicao }})</em>
          </li>
        </ol>
        <p v-else class="estado">Vazia</p>
      </section>
    </div>
  </section>
</template>
