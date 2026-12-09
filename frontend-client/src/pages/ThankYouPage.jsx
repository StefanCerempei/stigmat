import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { usePage } from '../hooks/usePage';

export default function ThankYouPage() {
  usePage('page-comanda', 'Mulțumim pentru comandă');
  const [params] = useSearchParams();
  const nr = params.get('nr') || '';
  const valid = /^STG-\d{4}-\d{4,}$/.test(nr);
  const sessionId = params.get('session_id') || '';
  // Întoarcere de pe pagina de plată Stripe: verificăm plata (și primim linkul cărții online).
  const [payment, setPayment] = useState(sessionId ? { loading: true } : null);

  useEffect(() => {
    if (!sessionId || !valid) return undefined;
    let tries = 0;
    let timer;
    let stopped = false;
    const check = async () => {
      try {
        const res = await api.orderPayment(nr, sessionId);
        if (stopped) return;
        setPayment(res);
        // Uneori confirmarea băncii întârzie câteva secunde
        if (!res.paid && ++tries < 10) timer = setTimeout(check, 3000);
      } catch (err) {
        if (!stopped) setPayment({ error: err.message });
      }
    };
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [nr, sessionId, valid]);

  const paidOnline = payment?.paid && payment.format === 'online';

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

        {payment?.loading && <p>Verificăm plata...</p>}
        {payment?.error && <p>{payment.error} Dacă ai plătit, te contactăm noi în curând.</p>}
        {payment && !payment.loading && !payment.error && !payment.paid && (
          <p>Plata se confirmă. Pagina se actualizează singură; dacă durează, te contactăm noi pe email.</p>
        )}

        {paidOnline ? (
          <>
            <p>
              Plata a fost confirmată. Cartea <i>Stigmat</i> în format PDF te așteaptă mai jos. Ți-am trimis linkul și pe email.
            </p>
            {payment.downloadUrl && (
              <div className="form-footer">
                <a className="btn-next" href={payment.downloadUrl}>Descarcă cartea (PDF)</a>
              </div>
            )}
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              Linkul e valabil {payment.downloadDays} de zile și pentru maximum {payment.maxDownloads} descărcări.
            </p>
          </>
        ) : (
          <p>
            {payment?.paid && 'Plata a fost confirmată. '}Am primit comanda ta pentru volumul <i>Stigmat</i>. Te vom contacta în
            curând la telefon sau pe email pentru confirmare și detaliile de livrare.
          </p>
        )}

        <div className="form-footer">
          <Link className={paidOnline ? 'btn-back' : 'btn-next'} to="/">Înapoi pe site</Link>
        </div>
      </div>
    </div>
  );
}
