<script setup>
defineProps({
  modelValue: { type: Number, default: 3 },
  nome: { type: String, default: '' }
});
defineEmits(['update:modelValue']);
</script>

<template>
  <span class="estrelas" role="group" :aria-label="`Nível de ${nome}: ${modelValue} de 5 estrelas`">
    <button
      v-for="n in 5"
      :key="n"
      type="button"
      class="estrela"
      :class="{ cheia: n <= modelValue }"
      :aria-label="`${n} ${n === 1 ? 'estrela' : 'estrelas'}`"
      :aria-pressed="n === modelValue"
      @click="$emit('update:modelValue', n)"
    >★</button>
  </span>
</template>
