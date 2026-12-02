import React, { useState } from 'react';

export default function ProdutoCard({ produto, onAdicionarAoCarrinho }) {
  const [favorito, setFavorito] = useState(false);

  const precoFormatado = Number(produto.preco).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const detalhesEntries = produto.detalhes ? Object.entries(produto.detalhes) : [];

  return (
    <div className="col-12 col-md-6 col-lg-4">
      <div className="card h-100 shadow-sm">
        <img
          src={produto.img || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=500&q=80'}
          className="card-img-top"
          alt={produto.nome}
        />
        <div className="card-body d-flex flex-column">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="badge text-bg-secondary text-uppercase">{produto.categoria}</span>
            <small className="text-muted">Estoque: {produto.estoque}</small>
          </div>

          <h5 className="card-title">{produto.nome}</h5>
          <p className="card-text fw-bold text-primary mb-2">{precoFormatado}</p>

          {detalhesEntries.length > 0 && (
            <ul className="list-unstyled small text-muted mb-3">
              {detalhesEntries.map(([chave, valor]) => (
                <li key={chave}>
                  <strong>{chave}:</strong> {String(valor)}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto d-flex gap-2">
            <button
              className={favorito ? 'btn btn-danger' : 'btn btn-outline-danger'}
              onClick={() => setFavorito(!favorito)}
            >
              {favorito ? '♥' : '♡'}
            </button>
            <button
              onClick={onAdicionarAoCarrinho}
              disabled={produto.estoque <= 0}
              className="btn btn-primary flex-grow-1"
            >
              <i className="bi bi-plus-circle me-1"></i>
              {produto.estoque > 0 ? 'Adicionar' : 'Esgotado'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}