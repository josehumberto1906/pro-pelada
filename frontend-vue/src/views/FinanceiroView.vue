<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { api } from '../api';
import { sucesso, erro } from '../composables/useToast';
import StateMessage from '../components/StateMessage.vue';
import { formatarMoeda, formatarData } from '../lib/formatar';

const status = ref('carregando');
const mensagemErro = ref('');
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
    mensagemErro.value = e.message;
    status.value = 'erro';
  }
}
onMounted(carregar);

const arrecadado = computed(() => pagamentos.value.filter((p) => p.status === 'Pago').reduce((s, p) => s + p.valor, 0));
const pagos = computed(() => pagamentos.value.filter((p) => p.status === 'Pago').length);
const pendentes = computed(() => pagamentos.value.filter((p) => p.status === 'Pendente').length);

// ---- Nova partida ----
const partida = reactive({ custoTotal: '' });
const erroPartida = ref('');
const criandoPartida = ref(false);

async function criarPartida() {
  const custo = parseFloat(partida.custoTotal);
  if (Number.isNaN(custo) || custo <= 0) {
    erroPartida.value = 'Informe um valor maior que zero.';
    return;
  }
  erroPartida.value = '';
  criandoPartida.value = true;
  try {
    await api.post('/partidas', { custoTotal: custo });
    partida.custoTotal = '';
    sucesso('Partida criada.');
    await carregar();
  } catch (e) {
    erro(e.message);
  } finally {
    criandoPartida.value = false;
  }
}

// ---- Novo pagamento ----
const pagamento = reactive({ jogadorId: '', partidaId: '', valor: '', metodo: 'Pix', status: 'Pago' });
const errosPag = reactive({ jogadorId: '', partidaId: '', valor: '' });
const registrando = ref(false);

function validarPagamento() {
  errosPag.jogadorId = pagamento.jogadorId ? '' : 'Escolha o jogador.';
  errosPag.partidaId = pagamento.partidaId ? '' : 'Escolha a partida.';
  const v = parseFloat(pagamento.valor);
  errosPag.valor = !Number.isNaN(v) && v > 0 ? '' : 'Informe um valor maior que zero.';
  return !errosPag.jogadorId && !errosPag.partidaId && !errosPag.valor;
}

async function registrarPagamento() {
  if (!validarPagamento()) return;
  registrando.value = true;
  try {
    await api.post('/pagamentos', {
      jogadorId: Number(pagamento.jogadorId),
      partidaId: Number(pagamento.partidaId),
      valor: parseFloat(pagamento.valor),
      metodo: pagamento.metodo,
      status: pagamento.status
    });
    Object.assign(pagamento, { jogadorId: '', partidaId: '', valor: '' });
    sucesso('Pagamento registrado!');
    await carregar();
  } catch (e) {
    erro(e.message);
  } finally {
    registrando.value = false;
  }
}
</script>

<template>
  <h1>Financeiro</h1>
  <p class="subtitulo">Partidas e pagamentos.</p>

  <StateMessage v-if="status !== 'ok'" :estado="status" :mensagem="mensagemErro" @tentar="carregar" />

  <template v-else>
    <div class="grade-resumo">
      <div class="card resumo"><span class="resumo-rotulo">Arrecadado</span><strong>{{ formatarMoeda(arrecadado) }}</strong></div>
      <div class="card resumo"><span class="resumo-rotulo">Pagos</span><strong>{{ pagos }}</strong></div>
      <div class="card resumo"><span class="resumo-rotulo">Pendentes</span><strong>{{ pendentes }}</strong></div>
    </div>

    <section class="card">
      <h2>Nova partida</h2>
      <form class="form-linha" novalidate @submit.prevent="criarPartida">
        <div class="campo">
          <label for="pt-custo">Custo total (R$)</label>
          <input
            id="pt-custo" v-model="partida.custoTotal" type="number" step="0.01" min="0"
            :aria-invalid="!!erroPartida" :aria-describedby="erroPartida ? 'pt-custo-erro' : undefined"
          />
          <p v-if="erroPartida" id="pt-custo-erro" class="campo-erro">{{ erroPartida }}</p>
        </div>
        <button type="submit" class="btn btn-primario" :disabled="criandoPartida">Criar partida</button>
      </form>
    </section>

    <section class="card">
      <h2>Registrar pagamento</h2>
      <form class="form-linha" novalidate @submit.prevent="registrarPagamento">
        <div class="campo">
          <label for="pg-jogador">Jogador</label>
          <select id="pg-jogador" v-model="pagamento.jogadorId" :aria-invalid="!!errosPag.jogadorId" :aria-describedby="errosPag.jogadorId ? 'pg-jogador-erro' : undefined">
            <option value="" disabled>Selecione o jogador...</option>
            <option v-for="j in jogadores" :key="j.id" :value="j.id">{{ j.nome }} ({{ j.posicao }})</option>
          </select>
          <p v-if="errosPag.jogadorId" id="pg-jogador-erro" class="campo-erro">{{ errosPag.jogadorId }}</p>
        </div>
        <div class="campo">
          <label for="pg-partida">Partida</label>
          <select id="pg-partida" v-model="pagamento.partidaId" :aria-invalid="!!errosPag.partidaId" :aria-describedby="errosPag.partidaId ? 'pg-partida-erro' : undefined">
            <option value="" disabled>Selecione a partida...</option>
            <option v-for="p in partidas" :key="p.id" :value="p.id">
              Jogo de {{ formatarData(p.data) }} — {{ p.status }} — {{ formatarMoeda(p.custoTotal) }}
            </option>
          </select>
          <p v-if="errosPag.partidaId" id="pg-partida-erro" class="campo-erro">{{ errosPag.partidaId }}</p>
        </div>
        <div class="campo">
          <label for="pg-valor">Valor (R$)</label>
          <input id="pg-valor" v-model="pagamento.valor" type="number" step="0.01" min="0" :aria-invalid="!!errosPag.valor" :aria-describedby="errosPag.valor ? 'pg-valor-erro' : undefined" />
          <p v-if="errosPag.valor" id="pg-valor-erro" class="campo-erro">{{ errosPag.valor }}</p>
        </div>
        <div class="campo">
          <label for="pg-metodo">Método</label>
          <select id="pg-metodo" v-model="pagamento.metodo">
            <option>Pix</option>
            <option>Dinheiro</option>
            <option>Transferência</option>
          </select>
        </div>
        <div class="campo">
          <label for="pg-status">Status</label>
          <select id="pg-status" v-model="pagamento.status">
            <option>Pago</option>
            <option>Pendente</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primario" :disabled="registrando">Registrar</button>
      </form>
    </section>

    <section class="card">
      <h2>Pagamentos</h2>
      <StateMessage v-if="!pagamentos.length" estado="vazio" mensagem="Nenhum pagamento registrado." />
      <div v-else class="tabela-wrap" role="region" aria-label="Lista de pagamentos" tabindex="0">
        <table>
          <caption class="sr-only">Pagamentos registrados</caption>
          <thead>
            <tr>
              <th scope="col">Jogador</th><th scope="col">Partida</th><th scope="col">Valor</th>
              <th scope="col">Método</th><th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pagamentos" :key="p.id">
              <td>{{ p.jogador?.nome }}</td>
              <td>{{ p.partida ? formatarData(p.partida.data) : '-' }}</td>
              <td>{{ formatarMoeda(p.valor) }}</td>
              <td>{{ p.metodo }}</td>
              <td><span class="badge" :class="p.status === 'Pago' ? 'badge-ok' : 'badge-pendente'">{{ p.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </template>
</template>
