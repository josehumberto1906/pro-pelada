<script setup>
import { ref, reactive, onMounted } from 'vue';
import { api } from '../api';
import { sucesso, erro } from '../composables/useToast';
import StateMessage from '../components/StateMessage.vue';
import { formatarData } from '../lib/formatar';

const status = ref('carregando');
const mensagemErro = ref('');
const ranking = ref([]);
const jogadores = ref([]);
const partidas = ref([]);

async function carregar() {
  status.value = 'carregando';
  try {
    [ranking.value, jogadores.value, partidas.value] = await Promise.all([
      api.get('/artilharia'), api.get('/jogadores'), api.get('/partidas')
    ]);
    status.value = 'ok';
  } catch (e) {
    mensagemErro.value = e.message;
    status.value = 'erro';
  }
}
onMounted(carregar);

// ---- Registrar desempenho de um jogador numa partida ----
const form = reactive({ jogadorId: '', partidaId: '', gols: 0, assistencias: 0, cartoesAmarelos: 0, cartaoVermelho: false });
const erros = reactive({ jogadorId: '', partidaId: '', numeros: '' });
const enviando = ref(false);

const inteiroValido = (v) => Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 99;

function validar() {
  erros.jogadorId = form.jogadorId ? '' : 'Escolha o jogador.';
  erros.partidaId = form.partidaId ? '' : 'Escolha a partida.';
  erros.numeros = [form.gols, form.assistencias, form.cartoesAmarelos].every(inteiroValido)
    ? '' : 'Gols, assistências e cartões devem ser números inteiros de 0 a 99.';
  return !erros.jogadorId && !erros.partidaId && !erros.numeros;
}

async function registrar() {
  if (!validar()) return;
  enviando.value = true;
  try {
    await api.post('/estatisticas', {
      jogadorId: Number(form.jogadorId),
      partidaId: Number(form.partidaId),
      gols: Number(form.gols),
      assistencias: Number(form.assistencias),
      cartoesAmarelos: Number(form.cartoesAmarelos),
      cartaoVermelho: form.cartaoVermelho
    });
    Object.assign(form, { jogadorId: '', gols: 0, assistencias: 0, cartoesAmarelos: 0, cartaoVermelho: false });
    sucesso('Desempenho registrado!');
    await carregar();
  } catch (e) {
    erro(e.message);
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <h1>Estatísticas e Artilharia</h1>
  <p class="subtitulo">Os dez maiores artilheiros e o registro de desempenho por partida.</p>

  <StateMessage v-if="status !== 'ok'" :estado="status" :mensagem="mensagemErro" @tentar="carregar" />

  <template v-else>
    <section class="card">
      <h2>Top 10 artilheiros</h2>
      <StateMessage v-if="!ranking.length" estado="vazio" mensagem="Ainda não há estatísticas registradas." />
      <div v-else class="tabela-wrap" role="region" aria-label="Ranking de artilheiros" tabindex="0">
        <table>
          <caption class="sr-only">Ranking de gols e assistências</caption>
          <thead><tr><th scope="col">#</th><th scope="col">Jogador</th><th scope="col">Gols</th><th scope="col">Assistências</th></tr></thead>
          <tbody>
            <tr v-for="(r, i) in ranking" :key="r.jogadorId">
              <td>{{ i + 1 }}</td>
              <td><strong>{{ r.nome }}</strong></td>
              <td>{{ r.gols }}</td>
              <td>{{ r.assistencias }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <h2>Registrar desempenho</h2>
      <form class="form-linha" novalidate @submit.prevent="registrar">
        <div class="campo">
          <label for="es-jogador">Jogador</label>
          <select id="es-jogador" v-model="form.jogadorId" :aria-invalid="!!erros.jogadorId" :aria-describedby="erros.jogadorId ? 'es-jogador-erro' : undefined">
            <option value="" disabled>Selecione o jogador...</option>
            <option v-for="j in jogadores" :key="j.id" :value="j.id">{{ j.nome }}</option>
          </select>
          <p v-if="erros.jogadorId" id="es-jogador-erro" class="campo-erro">{{ erros.jogadorId }}</p>
        </div>
        <div class="campo">
          <label for="es-partida">Partida</label>
          <select id="es-partida" v-model="form.partidaId" :aria-invalid="!!erros.partidaId" :aria-describedby="erros.partidaId ? 'es-partida-erro' : undefined">
            <option value="" disabled>Selecione a partida...</option>
            <option v-for="p in partidas" :key="p.id" :value="p.id">Jogo de {{ formatarData(p.data) }} — {{ p.status }}</option>
          </select>
          <p v-if="erros.partidaId" id="es-partida-erro" class="campo-erro">{{ erros.partidaId }}</p>
        </div>
        <div class="campo campo-curto">
          <label for="es-gols">Gols</label>
          <input id="es-gols" v-model="form.gols" type="number" min="0" max="99" step="1" />
        </div>
        <div class="campo campo-curto">
          <label for="es-assist">Assistências</label>
          <input id="es-assist" v-model="form.assistencias" type="number" min="0" max="99" step="1" />
        </div>
        <div class="campo campo-curto">
          <label for="es-amarelos">Cartões amarelos</label>
          <input id="es-amarelos" v-model="form.cartoesAmarelos" type="number" min="0" max="99" step="1" />
        </div>
        <div class="campo campo-check">
          <input id="es-vermelho" v-model="form.cartaoVermelho" type="checkbox" />
          <label for="es-vermelho">Cartão vermelho</label>
        </div>
        <button type="submit" class="btn btn-primario" :disabled="enviando">Registrar</button>
      </form>
      <p v-if="erros.numeros" class="campo-erro">{{ erros.numeros }}</p>
    </section>
  </template>
</template>
