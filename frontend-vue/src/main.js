import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { definirAoExpirar } from './api';
import { sair } from './auth';
import { info } from './composables/useToast';
import './style.css';

// Se a API disser que a sessão expirou, volta ao login
definirAoExpirar(() => {
  sair();
  info('Sua sessão expirou. Entre novamente.');
  router.push({ name: 'login' });
});

createApp(App).use(router).mount('#app');
