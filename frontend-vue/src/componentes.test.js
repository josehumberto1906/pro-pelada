import { describe, it, expect, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createRouter, createMemoryHistory } from 'vue-router';

import StarRating from './components/StarRating.vue';
import StateMessage from './components/StateMessage.vue';
import TeamCard from './components/TeamCard.vue';
import PlayersTable from './components/PlayersTable.vue';
import PlayerForm from './components/PlayerForm.vue';
import LoginView from './views/LoginView.vue';
import NotFoundView from './views/NotFoundView.vue';

const roteador = () => createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => h('div') } }] });
const render = async (comp, props = {}) => {
  const app = createSSRApp({ render: () => h(comp, props) });
  app.use(roteador());
  return renderToString(app);
};

const j = (id, nome, nota = 3) => ({ id, nome, posicao: 'Volante', nota, presente: true });

describe('renderização dos componentes', () => {
  it('StarRating mostra 5 estrelas e marca a atual', async () => {
    const html = await render(StarRating, { modelValue: 4, nome: 'Zezão' });
    expect(html.match(/ estrelas?" aria-pressed/g)).toHaveLength(5);
    expect(html).toContain('4 de 5 estrelas');
  });

  it('StateMessage mostra os três estados', async () => {
    expect(await render(StateMessage, { estado: 'carregando' })).toContain('Carregando');
    expect(await render(StateMessage, { estado: 'erro', mensagem: 'Falhou' })).toContain('Tentar de novo');
    expect(await render(StateMessage, { estado: 'vazio', mensagem: 'Nada' })).toContain('Nada');
  });

  it('TeamCard mostra média, goleiro e jogadores', async () => {
    const html = await render(TeamCard, { letra: 'A', time: [j(1, 'Ana', 5), j(2, 'Beto', 4)], goleiro: { nome: 'Gol' } });
    expect(html).toContain('Média: 4.5');
    expect(html).toContain('Gol');
    expect(html).toContain('Time A venceu');
  });

  it('PlayersTable lista os jogadores com rótulos acessíveis', async () => {
    const html = await render(PlayersTable, { jogadores: [j(1, 'Ana'), j(2, 'Beto')] });
    expect(html).toContain('Ana está presente');
    expect(html).toContain('Excluir');
    expect(html.match(/<tr/g)).toHaveLength(3);
  });

  it('PlayerForm mostra os campos e as posições', async () => {
    const html = await render(PlayerForm);
    expect(html).toContain('Nome do jogador');
    expect(html).toContain('Meio-Campo');
  });

  it('LoginView mostra o formulário de login', async () => {
    const html = await render(LoginView);
    expect(html).toContain('Bem-vindo');
    expect(html).toContain('Esqueceu a senha?');
    expect(html).toContain('Continuar com Google');
  });

  it('NotFoundView mostra a mensagem', async () => {
    expect(await render(NotFoundView)).toContain('Página não encontrada');
  });
});
