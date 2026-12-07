<script setup>
import { ref, reactive } from 'vue';
import { api } from '../api';
import { sucesso, erro } from '../composables/useToast';
import { POSICOES } from '../lib/sorteio';

const emit = defineEmits(['criado']);

const form = reactive({ nome: '', posicao: '' });
const erros = reactive({ nome: '', posicao: '' });
const enviando = ref(false);

function validar() {
  erros.nome = form.nome.trim().length < 2 ? 'Informe o nome (mínimo de 2 letras).' : '';
  erros.posicao = form.posicao ? '' : 'Escolha a posição.';
  return !erros.nome && !erros.posicao;
}

async function enviar() {
  if (!validar()) return;
  enviando.value = true;
  try {
    const jogador = await api.post('/jogadores', { nome: form.nome.trim(), posicao: form.posicao });
    sucesso(`${jogador.nome} cadastrado!`);
    form.nome = '';
    form.posicao = '';
    emit('criado', jogador);
  } catch (e) {
    erro(e.message);
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <form class="form-linha" novalidate @submit.prevent="enviar">
    <div class="campo">
      <label for="jg-nome">Nome do jogador</label>
      <input
        id="jg-nome"
        v-model="form.nome"
        type="text"
        autocomplete="off"
        :aria-invalid="!!erros.nome"
        :aria-describedby="erros.nome ? 'jg-nome-erro' : undefined"
      />
      <p v-if="erros.nome" id="jg-nome-erro" class="campo-erro">{{ erros.nome }}</p>
    </div>
    <div class="campo">
      <label for="jg-posicao">Posição</label>
      <select
        id="jg-posicao"
        v-model="form.posicao"
        :aria-invalid="!!erros.posicao"
        :aria-describedby="erros.posicao ? 'jg-posicao-erro' : undefined"
      >
        <option value="" disabled>Escolha a posição...</option>
        <option v-for="p in POSICOES" :key="p" :value="p">{{ p }}</option>
      </select>
      <p v-if="erros.posicao" id="jg-posicao-erro" class="campo-erro">{{ erros.posicao }}</p>
    </div>
    <button type="submit" class="btn btn-primario" :disabled="enviando">
      {{ enviando ? 'Cadastrando...' : 'Cadastrar' }}
    </button>
  </form>
</template>
