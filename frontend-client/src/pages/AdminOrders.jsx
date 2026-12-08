import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { ORDER_STATUSES, statusLabel, formatMoney, formatLabel, PAYMENT_STATUS_LABELS } from '../utils/orderStatus';
import { StatusBadge } from './AdminLayout';

export default function AdminOrders() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const status = params.get('status') || '';
    const q = params.get('q') || '';
    const page = Number(params.get('page')) || 1;
    const [search, setSearch] = useState(q);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setError('');
        api.adminOrders({ status, q, page })
            .then((d) => !cancelled && setData(d))
            .catch((err) => !cancelled && setError(err.message));
        return () => {
            cancelled = true;
        };
    }, [status, q, page]);

    const update = (changes) => {
        const next = { status, q, page: '', ...changes };
        setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v !== null && v !== undefined)));
    };

    if (error) return <div className="error">{error}</div>;
    if (!data) return <p className="muted">Se încarcă comenzile...</p>;

    const all = Object.values(data.counts).reduce((a, b) => a + b, 0);
    const toShip = data.counts.confirmed + data.counts.paid;

    return (
        <>
            <section className="stats">
                <div className="stat"><span className="stat-num">{data.counts.new}</span><span className="stat-label">comenzi noi</span></div>
                <div className="stat"><span className="stat-num">{toShip}</span><span className="stat-label">de expediat</span></div>
                <div className="stat">
                    <span className="stat-num">{data.stats.books} + {data.stats.ebooks}</span>
                    <span className="stat-label">exemplare fizice + cărți online</span>
                </div>
                <div className="stat">
                    <span className="stat-num">{formatMoney(data.stats.amount, data.stats.currency)}</span>
                    <span className="stat-label">valoare (fără anulate și neplătite cu cardul)</span>
                </div>
            </section>

            <div className="panel">
                <div className="toolbar">
                    <div className="chips">
                        <button type="button" className={`chip ${status === '' ? 'active' : ''}`} onClick={() => update({ status: '' })}>
                            Toate <span>{all}</span>
                        </button>
                        {ORDER_STATUSES.map((s) => (
                            <button type="button" key={s.value} className={`chip ${status === s.value ? 'active' : ''}`} onClick={() => update({ status: s.value })}>
                                {s.label} <span>{data.counts[s.value]}</span>
                            </button>
                        ))}
                    </div>
                    <form
                        className="search"
                        onSubmit={(e) => {
                            e.preventDefault();
                            update({ q: search.trim() });
                        }}
                    >
                        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Caută nume, telefon, email, nr." />
                        <button type="submit" className="btn btn-primary">Caută</button>
                    </form>
                </div>

                {data.orders.length === 0 ? (
                    <p className="empty">
                        {all === 0
                            ? 'Încă nu a venit nicio comandă. Când cineva completează formularul de pe site, comanda apare aici.'
                            : 'Nicio comandă nu se potrivește filtrului.'}
                    </p>
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="orders">
                                <thead>
                                    <tr>
                                        <th>Nr.</th><th>Data</th><th>Client</th><th>Varianta</th><th>Contact</th><th className="num">Buc.</th>
                                        <th className="num">Total</th><th>Plată</th><th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.orders.map((o) => (
                                        <tr key={o.id} onClick={(e) => !e.target.closest('a') && navigate(`/admin/comenzi/${o.id}`)}>
                                            <td><Link to={`/admin/comenzi/${o.id}`} className="order-no">{o.code}</Link></td>
                                            <td className="nowrap">{o.createdAt}</td>
                                            <td>{o.first_name} {o.last_name}</td>
                                            <td>{formatLabel(o.format)}{o.format !== 'online' && o.autograph === 'Da' ? ' · autograf' : ''}</td>
                                            <td className="nowrap">
                                                {o.phone ? <a href={`tel:${o.phone}`}>{o.phone}</a> : <a href={`mailto:${o.email}`}>{o.email}</a>}
                                            </td>
                                            <td className="num">{o.quantity}</td>
                                            <td className="num nowrap">{formatMoney(o.total, o.currency)}</td>
                                            <td>
                                                {o.payment_method}
                                                <br />
                                                <span className={`pay pay-${o.payment_status}`}>{PAYMENT_STATUS_LABELS[o.payment_status]}</span>
                                            </td>
                                            <td><StatusBadge status={o.status}>{statusLabel(o.status)}</StatusBadge></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {data.pages > 1 && (
                            <nav className="pager">
                                {data.page > 1 && <button type="button" className="link" onClick={() => update({ page: data.page - 1 })}>‹ Înapoi</button>}
                                <span>Pagina {data.page} din {data.pages}</span>
                                {data.page < data.pages && <button type="button" className="link" onClick={() => update({ page: data.page + 1 })}>Înainte ›</button>}
                            </nav>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
