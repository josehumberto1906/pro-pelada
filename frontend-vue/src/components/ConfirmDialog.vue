<script setup>
import { ref, watch, nextTick } from 'vue';
import { dialogo, responder } from '../composables/useConfirm';

const el = ref(null);

// Usa o <dialog> nativo: prende o foco e fecha com Esc
watch(() => dialogo.aberto, async (aberto) => {
  await nextTick();
  if (!el.value) return;
  if (aberto && !el.value.open) el.value.showModal();
  if (!aberto && el.value.open) el.value.close();
});
</script>

<template>
  <dialog ref="el" class="dialogo" aria-labelledby="dlg-titulo" @cancel.prevent="responder(false)">
    <h2 id="dlg-titulo">{{ dialogo.titulo }}</h2>
    <p>{{ dialogo.texto }}</p>
    <div class="dialogo-acoes">
      <button type="button" class="btn" @click="responder(false)">Cancelar</button>
      <button type="button" class="btn btn-perigo" @click="responder(true)">{{ dialogo.confirmarTexto }}</button>
    </div>
  </dialog>
</template>
