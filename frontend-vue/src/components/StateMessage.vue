<script setup>
defineProps({
  estado: { type: String, required: true }, // 'carregando' | 'erro' | 'vazio'
  mensagem: { type: String, default: '' }
});
defineEmits(['tentar']);
</script>

<template>
  <p v-if="estado === 'carregando'" class="estado" role="status">Carregando...</p>
  <div v-else-if="estado === 'erro'" class="estado estado-erro" role="alert">
    <span>{{ mensagem || 'Não foi possível carregar os dados.' }}</span>
    <button type="button" class="btn" @click="$emit('tentar')">Tentar de novo</button>
  </div>
  <p v-else-if="estado === 'vazio'" class="estado">{{ mensagem || 'Nada por aqui ainda.' }}</p>
</template>
