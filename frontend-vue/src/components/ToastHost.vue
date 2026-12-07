<script setup>
import { toasts } from '../composables/useToast';
</script>

<template>
  <div class="toasts" aria-live="polite">
    <div
      v-for="t in toasts"
      :key="t.id"
      class="toast"
      :class="`toast-${t.tipo}`"
      :role="t.tipo === 'erro' ? 'alert' : undefined"
    >
      {{ t.texto }}
    </div>
  </div>
</template>
