const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatarMoeda = (valor) => moeda.format(Number(valor) || 0);
export const formatarData = (data) => new Date(data).toLocaleDateString('pt-BR');
