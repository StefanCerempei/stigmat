import React from 'react';
import { Link } from 'react-router-dom';
import { usePage } from '../hooks/usePage';

export default function NotFoundPage() {
    usePage('page-comanda', 'Pagina nu există – STIGMAT');
    return (
        <div className="container">
            <div className="sidebar">
                <img src="/coperta3.png" alt="Carte" />
            </div>
            <div className="form-section thanks">
                <h2>PAGINA NU EXISTĂ</h2>
                <p>Adresa pe care ai deschis-o nu mai există sau a fost mutată.</p>
                <div className="form-footer">
                    <Link className="btn-next" to="/">Înapoi pe site</Link>
                </div>
            </div>
        </div>
    );
}
