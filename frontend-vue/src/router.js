import { createRouter, createWebHistory } from 'vue-router';
import { logado } from './auth';

// As URLs são as mesmas do front anterior (/matches, /financial, /stats)
const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('./views/LoginView.vue'),
    meta: { publica: true, titulo: 'Entrar' }
  },
  {
    path: '/',
    component: () => import('./layouts/AppLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('./views/HomeView.vue'), meta: { titulo: 'Visão Geral' } },
      { path: 'matches', name: 'sorteio', component: () => import('./views/SorteioView.vue'), meta: { titulo: 'Sorteio de Times' } },
      { path: 'financial', name: 'financeiro', component: () => import('./views/FinanceiroView.vue'), meta: { titulo: 'Financeiro' } },
      { path: 'stats', name: 'estatisticas', component: () => import('./views/EstatisticasView.vue'), meta: { titulo: 'Estatísticas' } }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'nao-encontrada',
    component: () => import('./views/NotFoundView.vue'),
    meta: { publica: true, titulo: 'Página não encontrada' }
  }
];

const router = createRouter({ history: createWebHistory(), routes });

// Só entra nas telas internas quem está logado
router.beforeEach((to) => {
  if (!to.meta.publica && !logado.value) return { name: 'login' };
  if (to.name === 'login' && logado.value) return { name: 'home' };
});

router.afterEach((to) => {
  document.title = `${to.meta.titulo ?? 'Pro-Pelada'} | Gestão 4ssss`;
});

export default router;
