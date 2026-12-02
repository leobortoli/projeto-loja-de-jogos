import { useEffect, useMemo, useState } from 'react';
import { produtoService } from './services/api';

const CATEGORIAS_PADRAO = ['Consoles', 'Jogos', 'Acessórios', 'Action Figures'];

const normalizarTexto = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/s$/, '');

export default function App() {
  const [todosProdutos, setTodosProdutos] = useState([]);
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [carrinho, setCarrinho] = useState([]);
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [telaAtual, setTelaAtual] = useState('loja'); // 'loja' | 'confirmacao'
  const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [finalizando, setFinalizando] = useState(false);
  const [erroApi, setErroApi] = useState('');

  const getProdutoId = (item) =>
    item.id_produto || item.id || item._id?.$oid || item._id || item.nome;

  const carregarProdutos = async () => {
    try {
      setCarregando(true);
      setErroApi('');
      const dados = await produtoService.listar();
      setTodosProdutos(Array.isArray(dados) ? dados : []);
    } catch (err) {
      console.error(err);
      setErroApi('Não foi possível carregar os produtos da API C# (porta 5000).');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarProdutos();
  }, []);

  // Monta as abas da navbar combinando as categorias reais do banco com as padrão
  const abasNavbar = useMemo(() => {
    const doBanco = todosProdutos
      .map((p) => p.categoria)
      .filter(Boolean);
    const listaUnica = doBanco.length > 0 ? Array.from(new Set(doBanco)) : CATEGORIAS_PADRAO;
    return ['Todos', ...listaUnica];
  }, [todosProdutos]);

  // Filtra os produtos da aba selecionada sem falhar por plural ou acento
  const produtosFiltrados = useMemo(() => {
    if (categoriaAtiva === 'Todos') return todosProdutos;
    const alvo = normalizarTexto(categoriaAtiva);
    return todosProdutos.filter(
      (p) => normalizarTexto(p.categoria) === alvo
    );
  }, [todosProdutos, categoriaAtiva]);

  const adicionarAoCarrinho = (produto) => {
    const id = getProdutoId(produto);
    setCarrinho((prev) => {
      const existente = prev.find((item) => getProdutoId(item) === id);
      if (existente) {
        if (existente.quantidade >= Number(produto.estoque)) return prev;
        return prev.map((item) =>
          getProdutoId(item) === id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }
      return [...prev, { ...produto, quantidade: 1 }];
    });
    setCarrinhoAberto(true);
  };

  const alterarQuantidade = (id, delta) => {
    setCarrinho((prev) =>
      prev
        .map((item) => {
          if (getProdutoId(item) !== id) return item;
          const novaQtd = Math.min(Number(item.estoque), item.quantidade + delta);
          return { ...item, quantidade: novaQtd };
        })
        .filter((item) => item.quantidade > 0)
    );
  };

  const removerDoCarrinho = (id) => {
    setCarrinho((prev) => prev.filter((item) => getProdutoId(item) !== id));
  };

  const totalItens = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
  const valorTotal = carrinho.reduce(
    (acc, item) => acc + Number(item.preco || 0) * item.quantidade,
    0
  );

  const finalizarCompra = async () => {
    if (carrinho.length === 0 || finalizando) return;
    setFinalizando(true);

    let sincronizadoComBanco = true;

    for (const item of carrinho) {
      const idReal = item.id_produto || item.id || item._id?.$oid || item._id;
      const novoEstoque = Math.max(0, Number(item.estoque) - item.quantidade);

      if (idReal) {
        try {
          const respPatch = await fetch(
            `http://localhost:5000/api/produtos/${encodeURIComponent(idReal)}/estoque`,
            {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ estoque: novoEstoque }),
            }
          );

          if (!respPatch.ok) {
            const { quantidade, ...dadosProduto } = item;
            const respPut = await fetch(
              `http://localhost:5000/api/produtos/${encodeURIComponent(idReal)}`,
              {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...dadosProduto, estoque: novoEstoque }),
              }
            );
            if (!respPut.ok) sincronizadoComBanco = false;
          }
        } catch {
          sincronizadoComBanco = false;
        }
      }
    }

    // Atualiza o estoque exibido na vitrine imediatamente
    setTodosProdutos((prev) =>
      prev.map((prod) => {
        const comprado = carrinho.find(
          (c) => getProdutoId(c) === getProdutoId(prod)
        );
        if (!comprado) return prod;
        return {
          ...prod,
          estoque: Math.max(0, Number(prod.estoque) - comprado.quantidade),
        };
      })
    );

    // Salva os dados do recibo e pula para a tela de confirmação
    setPedidoConfirmado({
      numero: Math.floor(100000 + Math.random() * 900000),
      data: new Date().toLocaleString('pt-BR'),
      itens: [...carrinho],
      total: valorTotal,
      sincronizadoComBanco,
    });

    setCarrinho([]);
    setCarrinhoAberto(false);
    setFinalizando(false);
    setTelaAtual('confirmacao');

    if (sincronizadoComBanco) {
      carregarProdutos();
    }
  };

  const formatarMoeda = (valor) =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  return (
    <div style={{ fontFamily: 'sans-serif', background: '#0f172a', color: '#f8fafc', minHeight: '100vh' }}>
      {/* Navbar Superior */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', background: '#1e293b', borderBottom: '1px solid #334155', flexWrap: 'wrap', gap: '12px' }}>
        <button
          onClick={() => setTelaAtual('loja')}
          style={{ background: 'transparent', border: 'none', color: '#f8fafc', fontSize: '1.4rem', fontWeight: 'bold', cursor: 'pointer', padding: 0 }}
        >
          Loja de Games
        </button>

        {telaAtual === 'loja' && (
          <nav style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {abasNavbar.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoriaAtiva(cat)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: '1px solid #475569',
                  background: categoriaAtiva === cat ? '#6366f1' : '#0f172a',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: categoriaAtiva === cat ? 'bold' : 'normal',
                }}
              >
                {cat}
              </button>
            ))}
          </nav>
        )}

        <button
          onClick={() => setCarrinhoAberto(true)}
          style={{ background: '#6366f1', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Carrinho ({totalItens})
        </button>
      </header>

      {/* TELA 1: VITRINE DA LOJA */}
      {telaAtual === 'loja' && (
        <>
          {erroApi && (
            <div style={{ margin: '20px 32px 0', padding: '12px 16px', background: '#7f1d1d', borderRadius: '8px' }}>
              {erroApi}
            </div>
          )}

          <main style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px', padding: '28px 32px 40px' }}>
            {carregando ? (
              <p>Carregando produtos...</p>
            ) : produtosFiltrados.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>Nenhum produto encontrado nesta categoria.</p>
            ) : (
              produtosFiltrados.map((produto) => {
                const id = getProdutoId(produto);
                const semEstoque = Number(produto.estoque) <= 0;
                return (
                  <div key={id} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', background: '#334155', padding: '4px 8px', borderRadius: '6px' }}>
                        {produto.categoria}
                      </span>
                      <h3 style={{ margin: '12px 0 6px' }}>{produto.nome}</h3>
                      {produto.detalhes && typeof produto.detalhes === 'object' && (
                        <ul style={{ paddingLeft: '16px', margin: '8px 0', fontSize: '0.85rem', color: '#94a3b8' }}>
                          {Object.entries(produto.detalhes).map(([chave, valor]) => (
                            <li key={chave}>
                              <strong>{chave}:</strong> {String(valor)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div style={{ marginTop: '14px' }}>
                      <p style={{ fontSize: '1.2rem', fontWeight: 'bold', margin: '0 0 4px', color: '#38bdf8' }}>
                        {formatarMoeda(produto.preco)}
                      </p>
                      <p style={{ fontSize: '0.85rem', color: semEstoque ? '#f87171' : '#94a3b8', margin: '0 0 12px' }}>
                        Estoque: {produto.estoque} un.
                      </p>
                      <button
                        disabled={semEstoque}
                        onClick={() => adicionarAoCarrinho(produto)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '8px',
                          border: 'none',
                          background: semEstoque ? '#475569' : '#10b981',
                          color: '#fff',
                          fontWeight: 'bold',
                          cursor: semEstoque ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {semEstoque ? 'Esgotado' : 'Adicionar ao Carrinho'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </main>
        </>
      )}

      {/* TELA 2: CONFIRMAÇÃO DE COMPRA FINALIZADA */}
      {telaAtual === 'confirmacao' && pedidoConfirmado && (
        <section style={{ maxWidth: '640px', margin: '40px auto', padding: '28px', background: '#1e293b', border: '1px solid #334155', borderRadius: '14px' }}>
          <div style={{ display: 'inline-block', padding: '6px 12px', background: '#065f46', color: '#a7f3d0', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '12px' }}>
            Pedido Concluído
          </div>
          <h2 style={{ margin: '0 0 6px' }}>Compra realizada com sucesso!</h2>
          <p style={{ color: '#94a3b8', margin: '0 0 20px', fontSize: '0.9rem' }}>
            Pedido <strong>#{pedidoConfirmado.numero}</strong> • {pedidoConfirmado.data}
          </p>

          <div style={{ borderTop: '1px solid #334155', borderBottom: '1px solid #334155', padding: '16px 0', marginBottom: '20px' }}>
            {pedidoConfirmado.itens.map((item) => (
              <div key={getProdutoId(item)} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span>
                  {item.quantidade}x {item.nome}
                </span>
                <strong>{formatarMoeda(Number(item.preco) * item.quantidade)}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '24px' }}>
            <span>Total Pago:</span>
            <span style={{ color: '#38bdf8' }}>{formatarMoeda(pedidoConfirmado.total)}</span>
          </div>

          <button
            onClick={() => {
              setTelaAtual('loja');
              setCategoriaAtiva('Todos');
            }}
            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#6366f1', color: '#fff', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}
          >
            Voltar para a Loja
          </button>
        </section>
      )}

      {/* GAVETA LATERAL DO CARRINHO */}
      {carrinhoAberto && (
        <div
          onClick={() => setCarrinhoAberto(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'flex-end', zIndex: 50 }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{ width: '380px', maxWidth: '90vw', background: '#1e293b', height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderLeft: '1px solid #334155' }}
          >
            <div style={{ overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ margin: 0 }}>Seu Carrinho</h2>
                <button
                  onClick={() => setCarrinhoAberto(false)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.3rem', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              {carrinho.length === 0 ? (
                <p style={{ color: '#94a3b8' }}>Seu carrinho está vazio.</p>
              ) : (
                carrinho.map((item) => {
                  const id = getProdutoId(item);
                  return (
                    <div key={id} style={{ borderBottom: '1px solid #334155', paddingBottom: '12px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{item.nome}</strong>
                        <button
                          onClick={() => removerDoCarrinho(id)}
                          style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          Remover
                        </button>
                      </div>
                      <p style={{ margin: '4px 0 8px', color: '#38bdf8' }}>
                        {formatarMoeda(item.preco)} x {item.quantidade}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button
                          onClick={() => alterarQuantidade(id, -1)}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #475569', background: '#0f172a', color: '#fff', cursor: 'pointer' }}
                        >
                          -
                        </button>
                        <span>{item.quantidade}</span>
                        <button
                          onClick={() => alterarQuantidade(id, 1)}
                          disabled={item.quantidade >= Number(item.estoque)}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #475569', background: '#0f172a', color: '#fff', cursor: 'pointer' }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {carrinho.length > 0 && (
              <div style={{ borderTop: '1px solid #334155', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '14px' }}>
                  <span>Total:</span>
                  <span>{formatarMoeda(valorTotal)}</span>
                </div>
                <button
                  disabled={finalizando}
                  onClick={finalizarCompra}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#10b981', color: '#fff', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}
                >
                  {finalizando ? 'Processando...' : 'Finalizar Compra'}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}