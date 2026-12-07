<script setup>
import { ref, reactive, computed } from 'vue';
import { useRouter } from 'vue-router';
import { entrar, cadastrar } from '../auth';
import { info } from '../composables/useToast';

const router = useRouter();

const modo = ref('login'); // 'login' | 'cadastro'
const cadastro = computed(() => modo.value === 'cadastro');
const form = reactive({ nome: '', email: '', senha: '' });
const erros = reactive({ nome: '', email: '', senha: '' });
const erroGeral = ref('');
const mostrarSenha = ref(false);
const enviando = ref(false);

function alternarModo() {
  modo.value = cadastro.value ? 'login' : 'cadastro';
  erroGeral.value = '';
  Object.assign(erros, { nome: '', email: '', senha: '' });
}

function validar() {
  erros.nome = cadastro.value && form.nome.trim().length < 2 ? 'Informe seu nome.' : '';
  erros.email = /^\S+@\S+\.\S+$/.test(form.email.trim()) ? '' : 'Informe um e-mail válido.';
  if (!form.senha) erros.senha = 'Informe a senha.';
  else if (cadastro.value && form.senha.length < 8) erros.senha = 'A senha deve ter pelo menos 8 caracteres.';
  else erros.senha = '';
  return !erros.nome && !erros.email && !erros.senha;
}

async function enviar() {
  erroGeral.value = '';
  if (!validar()) return;
  enviando.value = true;
  try {
    if (cadastro.value) await cadastrar(form.nome.trim(), form.email.trim(), form.senha);
    else await entrar(form.email.trim(), form.senha);
    router.push({ name: 'home' });
  } catch (e) {
    erroGeral.value = e.message;
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <div class="login">
    <section class="login-hero">
      <h2>A gestão da sua pelada levada a sério</h2>
      <p>Organize times, gerencie finanças e acompanhe estatísticas como um profissional.</p>
    </section>

    <main class="login-painel">
      <div class="login-card">
        <div class="login-logo" aria-hidden="true">⚽</div>
        <h1>{{ cadastro ? 'Criar conta' : 'Bem-vindo' }}</h1>
        <p class="login-sub">{{ cadastro ? 'Cadastre-se para começar.' : 'Entre na sua conta para continuar.' }}</p>

        <form novalidate @submit.prevent="enviar">
          <div v-if="cadastro" class="campo">
            <label for="lg-nome">Nome</label>
            <input
              id="lg-nome" v-model="form.nome" type="text" autocomplete="name" placeholder="Seu nome"
              :aria-invalid="!!erros.nome" :aria-describedby="erros.nome ? 'lg-nome-erro' : undefined"
            />
            <p v-if="erros.nome" id="lg-nome-erro" class="campo-erro">{{ erros.nome }}</p>
          </div>

          <div class="campo">
            <label for="lg-email">E-mail</label>
            <input
              id="lg-email" v-model="form.email" type="email" autocomplete="email" placeholder="seu@email.com"
              :aria-invalid="!!erros.email" :aria-describedby="erros.email ? 'lg-email-erro' : undefined"
            />
            <p v-if="erros.email" id="lg-email-erro" class="campo-erro">{{ erros.email }}</p>
          </div>

          <div class="campo">
            <div class="linha-espalhada">
              <label for="lg-senha">Senha</label>
              <a
                href="#" class="link-verde"
                @click.prevent="info('A recuperação de senha ainda não está disponível. Fale com o administrador.')"
              >Esqueceu a senha?</a>
            </div>
            <div class="campo-senha">
              <input
                id="lg-senha" v-model="form.senha" :type="mostrarSenha ? 'text' : 'password'"
                :autocomplete="cadastro ? 'new-password' : 'current-password'" placeholder="••••••••"
                :aria-invalid="!!erros.senha" :aria-describedby="erros.senha ? 'lg-senha-erro' : undefined"
              />
              <button
                type="button" class="olho" :aria-label="mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'"
                @click="mostrarSenha = !mostrarSenha"
              >👁</button>
            </div>
            <p v-if="erros.senha" id="lg-senha-erro" class="campo-erro">{{ erros.senha }}</p>
          </div>

          <p v-if="erroGeral" class="aviso-erro" role="alert">{{ erroGeral }}</p>

          <button type="submit" class="btn btn-primario btn-largo" :disabled="enviando">
            {{ enviando ? 'Aguarde...' : cadastro ? 'Cadastrar' : 'Entrar' }}
          </button>
        </form>

        <div class="divisor"><span>ou</span></div>
        <button
          type="button" class="btn btn-largo"
          @click="info('O login com Google ainda não está disponível. Use e-mail e senha.')"
        >Continuar com Google</button>

        <p class="login-troca">
          {{ cadastro ? 'Já tem uma conta?' : 'Não tem uma conta?' }}
          <a href="#" class="link-verde" @click.prevent="alternarModo">{{ cadastro ? 'Entrar' : 'Cadastre-se' }}</a>
        </p>
      </div>
    </main>
  </div>
</template>
