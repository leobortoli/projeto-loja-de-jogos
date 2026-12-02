import React from 'react';

export default function Navbar({ cartCount }) {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark sticky-top">
      <div className="container">
        <a className="navbar-brand" href="#">Loja de Games</a>
        <div className="ms-auto">
          <button className="btn btn-outline-light d-flex align-items-center">
            <i className="bi bi-cart3 me-2"></i> Carrinho
            <span className="badge text-bg-danger ms-2 rounded-pill">{cartCount}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}