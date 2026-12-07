<script setup>
import { watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { sair } from '../auth';

const route = useRoute();
const router = useRouter();

// Ao trocar de tela, leva o foco para o conteúdo (ajuda teclado e leitores de tela)
watch(() => route.path, () => nextTick(() => document.getElementById('conteudo')?.focus()));

function fazerLogout() {
  sair();
  router.push({ name: 'login' });
}
</script>

<template>
  <a class="pular-link" href="#conteudo">Pular para o conteúdo</a>
  <div class="app">
    <aside class="lateral">
      <div class="marca"><span aria-hidden="true">⚽</span> Gestão 4ssss</div>
      <nav aria-label="Principal">
        <RouterLink to="/" class="menu-item" exact-active-class="ativo">🏠 Visão Geral</RouterLink>
        <RouterLink to="/matches" class="menu-item" active-class="ativo">⚙️ Sorteio de Times</RouterLink>
        <RouterLink to="/financial" class="menu-item" active-class="ativo">💰 Financeiro</RouterLink>
        <RouterLink to="/stats" class="menu-item" active-class="ativo">📊 Estatísticas</RouterLink>
      </nav>
      <button type="button" class="menu-item sair" @click="fazerLogout">🚪 Sair</button>
    </aside>
    <main id="conteudo" tabindex="-1">
      <RouterView />
    </main>
  </div>
</template>
