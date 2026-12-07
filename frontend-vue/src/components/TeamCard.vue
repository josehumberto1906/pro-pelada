<script setup>
import { computed } from 'vue';
import { mediaEstrelas, notaDe } from '../lib/sorteio';

const props = defineProps({
  letra: { type: String, required: true },
  time: { type: Array, required: true },
  goleiro: { type: Object, default: null }
});
defineEmits(['venceu']);

const media = computed(() => mediaEstrelas(props.time));
</script>

<template>
  <section class="time-card" :aria-label="`Time ${letra}`">
    <h3>Time {{ letra }}</h3>
    <p class="media">Média: {{ media }} ★</p>
    <ul class="lista-limpa">
      <li v-if="goleiro">🧤 <strong>{{ goleiro.nome }}</strong> <em>(Goleiro)</em></li>
      <li v-for="j in time" :key="j.id">
        <strong>{{ j.nome }}</strong> <em>({{ j.posicao }})</em>
        <span class="estrelas-mini" role="img" :aria-label="`${notaDe(j)} estrelas`">{{ '★'.repeat(notaDe(j)) }}</span>
      </li>
    </ul>
    <button type="button" class="btn btn-azul" @click="$emit('venceu')">🏆 Time {{ letra }} venceu</button>
  </section>
</template>
