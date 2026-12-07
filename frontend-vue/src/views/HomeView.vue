<script setup>
import { ref, computed, onMounted } from 'vue';
import { api } from '../api';
import StateMessage from '../components/StateMessage.vue';
import { formatarMoeda, formatarData } from '../lib/formatar';

const status = ref('carregando');
const mensagem = ref('');
const jogadores = ref([]);
const partidas = ref([]);
const pagamentos = ref([]);

async function carregar() {
  status.value = 'carregando';
  try {
    [jogadores.value, partidas.value, pagamentos.value] = await Promise.all([
      api.get('/jogadores'), api.get('/partidas'), api.get('/pagamentos')
    ]);
    status.value = 'ok';
  } catch (e) {
    mensagem.value = e.message;
    status.value = 'erro';
  }
}
onMounted(carregar);

const presentes = computed(() => jogadores.value.filter((j) => j.presente).length);
const arrecadado = computed(() => pagamentos.value.filter((p) => p.status === 'Pago').reduce((s, p) => s + p.valor, 0));
const pendentes = computed(() => pagamentos.value.filter((p) => p.status === 'Pendente').length);
const ultimas = computed(() => partidas.value.slice(0, 5));
</script>

<template>
  <h1>Visão Geral</h1>
  <p class="subtitulo">Resumo da sua temporada.</p>

  <StateMessage v-if="status !== 'ok'" :estado="status" :mensagem="mensagem" @tentar="carregar" />

  <template v-else>
    <div class="grade-resumo">
      <div class="card resumo"><span class="resumo-rotulo">Jogadores cadastrados</span><strong>{{ jogadores.length }}</strong></div>
      <div class="card resumo"><span class="resumo-rotulo">Presentes hoje</span><strong>{{ presentes }}</strong></div>
      <div class="card resumo"><span class="resumo-rotulo">Arrecadado</span><strong>{{ formatarMoeda(arrecadado) }}</strong></div>
      <div class="card resumo"><span class="resumo-rotulo">Pagamentos pendentes</span><strong>{{ pendentes }}</strong></div>
    </div>

    <section class="card">
      <h2>Últimas partidas</h2>
      <StateMessage v-if="!ultimas.length" estado="vazio" mensagem="Nenhuma partida registrada ainda." />
      <div v-else class="tabela-wrap" role="region" aria-label="Últimas partidas" tabindex="0">
        <table>
          <caption class="sr-only">Últimas partidas registradas</caption>
          <thead><tr><th scope="col">Data</th><th scope="col">Custo</th><th scope="col">Status</th></tr></thead>
          <tbody>
            <tr v-for="p in ultimas" :key="p.id">
              <td>{{ formatarData(p.data) }}</td>
              <td>{{ formatarMoeda(p.custoTotal) }}</td>
              <td><span class="badge">{{ p.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </template>
</template>
