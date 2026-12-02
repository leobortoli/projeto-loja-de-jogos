const API_BASE_URL = 'http://localhost:5000/api';

export const produtoService = {
  async listar(filtros = {}) {
    const params = new URLSearchParams();
    if (filtros.categoria) params.append('categoria', filtros.categoria);
    if (filtros.plataforma) params.append('plataforma', filtros.plataforma);
    if (filtros.tipo) params.append('tipo', filtros.tipo);
    if (filtros.personagem) params.append('personagem', filtros.personagem);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await fetch(`${API_BASE_URL}/produtos${query}`);
    if (!response.ok) throw new Error('Erro ao buscar produtos.');
    return await response.json();
  },

  async obterPorId(id) {
    const response = await fetch(`${API_BASE_URL}/produtos/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error('Produto não encontrado.');
    return await response.json();
  },

  async criar(produto) {
    const response = await fetch(`${API_BASE_URL}/produtos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(produto),
    });
    if (!response.ok) throw new Error('Erro ao cadastrar produto.');
    return await response.json();
  },

  async atualizar(id, produto) {
    const response = await fetch(`${API_BASE_URL}/produtos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(produto),
    });
    if (!response.ok) throw new Error('Erro ao atualizar produto.');
    return await response.json();
  },

  async excluir(id) {
    const response = await fetch(`${API_BASE_URL}/produtos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Erro ao excluir produto.');
    return await response.json();
  },
};