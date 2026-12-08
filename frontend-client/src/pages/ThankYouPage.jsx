import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePage } from '../hooks/usePage';

export default function ThankYouPage() {
  usePage('page-comanda', 'Mulțumim pentru comandă');
  const [params] = useSearchParams();
  const nr = params.get('nr') || '';
  const valid = /^STG-\d{4}-\d{4,}$/.test(nr);
  return (
    <div className="container">
      <div className="sidebar">
        <img src="/coperta3.png" alt="Carte" />
      </div>
      <div className="form-section thanks">
        <h2>MULȚUMIM PENTRU COMANDĂ!</h2>
        {valid && (
          <p className="order-number">
            Numărul comenzii: <strong>{nr}</strong>
          </p>
        )}
        <p>
          Am primit comanda ta pentru volumul <i>Stigmat</i>. Te vom contacta în curând la telefon sau pe email pentru
          confirmare și detaliile de livrare.
        </p>
        <div className="form-footer">
          <Link className="btn-next" to="/">Înapoi pe site</Link>
        </div>
      </div>
    </div>
  );
}
