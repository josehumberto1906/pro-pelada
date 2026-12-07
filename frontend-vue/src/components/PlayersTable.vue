<script setup>
import StarRating from './StarRating.vue';

defineProps({ jogadores: { type: Array, required: true } });
defineEmits(['presenca', 'nota', 'excluir']);
</script>

<template>
  <div class="tabela-wrap" role="region" aria-label="Lista de jogadores" tabindex="0">
    <table>
      <caption class="sr-only">Jogadores cadastrados, com presença, posição e nível em estrelas</caption>
      <thead>
        <tr>
          <th scope="col" class="centro">Presente</th>
          <th scope="col">Nome do craque</th>
          <th scope="col">Posição</th>
          <th scope="col">Nível</th>
          <th scope="col" class="centro">Ação</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="j in jogadores" :key="j.id">
          <td class="centro">
            <input
              type="checkbox"
              :checked="j.presente"
              :aria-label="`${j.nome} está presente`"
              @change="$emit('presenca', j, $event.target.checked)"
            />
          </td>
          <td><strong>{{ j.nome }}</strong></td>
          <td><span class="badge">{{ j.posicao }}</span></td>
          <td>
            <StarRating :model-value="j.nota ?? 3" :nome="j.nome" @update:model-value="(n) => $emit('nota', j, n)" />
          </td>
          <td class="centro">
            <button type="button" class="btn btn-perigo btn-pequeno" @click="$emit('excluir', j)">
              Excluir<span class="sr-only"> {{ j.nome }}</span>
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
