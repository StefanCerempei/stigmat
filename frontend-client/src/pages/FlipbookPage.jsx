import React from 'react';
import { Link } from 'react-router-dom';
import Flipbook from '../components/Flipbook';
import { usePage } from '../hooks/usePage';

/** Pagina „Răsfoiește cartea”: cartea Heyzine, cu butoane spre comandă și înapoi. */
export default function FlipbookPage() {
  usePage('page-home', 'Răsfoiește cartea – STIGMAT');
  return (
    <main className="flipbook-page">
      <h1 className="flipbook-title">STIGMAT</h1>
      <p className="flipbook-subtitle">Răsfoiește cartea</p>
      <Flipbook url="https://heyzine.com/flip-book/066cd3b23b.html" />
      <div className="flipbook-actions">
        <Link to="/comanda" className="flipbook-button">Comandă cartea</Link>
        <Link to="/" className="flipbook-button secondary">Înapoi</Link>
      </div>
    </main>
  );
}
