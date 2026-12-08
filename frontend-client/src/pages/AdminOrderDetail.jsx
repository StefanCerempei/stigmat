import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ORDER_STATUSES, statusLabel, formatMoney, formatLabel, PAYMENT_STATUS_LABELS } from '../utils/orderStatus';
import { StatusBadge } from './AdminLayout';

export default function AdminOrderDetail() {
    const { id } = useParams();
    const { setFlash } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [status, setStatus] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const d = await api.adminOrder(id);
            setData(d);
            setStatus(d.order.status);
            setError('');
        } catch (err) {
            setError(err.message);
        }
    }, [id]);

    useEffect(() => {
        setData(null);
        load();
    }, [load]);

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.adminUpdateOrder(id, { status, note });
            if (res.changed) setFlash(`Status schimbat în „${statusLabel(res.status)}”.`);
            else if (note.trim()) setFlash('Notița a fost adăugată.');
            setNote('');
            await load();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (error && !data) {
        return (
            <div className="panel">
                <p className="empty">{error} <Link to="/admin">Înapoi la comenzi</Link></p>
            </div>
        );
    }
    if (!data) return <p className="muted">Se încarcă...</p>;

    const { order, events, prevId, nextId } = data;

    return (
        <>
            <div className="detail-head">
                <Link to="/admin" className="back">‹ Toate comenzile</Link>
                <div className="detail-nav">
                    {nextId && <Link to={`/admin/comenzi/${nextId}`}>‹ Mai nouă</Link>}
                    {prevId && <Link to={`/admin/comenzi/${prevId}`}>Mai veche ›</Link>}
                </div>
            </div>

            <div className="detail-title">
                <h1>{order.code}</h1>
                <StatusBadge status={order.status}>{statusLabel(order.status)}</StatusBadge>
                <span className="muted">plasată pe {order.createdAt}</span>
            </div>

            {error && <div className="error">{error}</div>}

            <div className="detail-grid">
                <div className="panel">
                    <h2>Client</h2>
                    <dl>
                        <dt>Nume</dt><dd>{order.first_name} {order.last_name}</dd>
                        {order.phone && (<><dt>Telefon</dt><dd><a href={`tel:${order.phone}`}>{order.phone}</a></dd></>)}
                        <dt>Email</dt>
                        <dd><a href={`mailto:${order.email}?subject=${encodeURIComponent(`Comanda ${order.code} – Stigmat`)}`}>{order.email}</a></dd>
                        {order.format !== 'online' && (<><dt>Adresă de livrare</dt><dd className="pre">{order.address}</dd></>)}
                    </dl>
                </div>

                <div className="panel">
                    <h2>Comandă</h2>
                    <dl>
                        <dt>Varianta</dt><dd>{formatLabel(order.format)}</dd>
                        <dt>Cantitate</dt><dd>{order.quantity} × {formatMoney(order.unit_price, order.currency)}</dd>
                        {order.format !== 'online' && (<><dt>Livrare</dt><dd>{order.shipping === 0 ? 'Gratuită' : formatMoney(order.shipping, order.currency)}</dd></>)}
                        <dt>Total</dt><dd className="total">{formatMoney(order.total, order.currency)}</dd>
                        <dt>Metodă de plată</dt><dd>{order.payment_method}</dd>
                        <dt>Plată</dt>
                        <dd>
                            <span className={`pay pay-${order.payment_status}`}>{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                            {order.paidAt && <span className="muted"> · {order.paidAt}</span>}
                        </dd>
                        {order.stripe_payment_intent && (<><dt>Stripe</dt><dd className="muted">{order.stripe_payment_intent}</dd></>)}
                        {order.format === 'online' && order.hasDownload && (
                            <><dt>Descărcări</dt><dd>{order.download_count} din {order.maxDownloads} · link valabil până pe {order.downloadExpiresAt}</dd></>
                        )}
                        {order.format !== 'online' && (<><dt>Autograf</dt><dd>{order.autograph}</dd></>)}
                    </dl>
                </div>

                <div className="panel">
                    <h2>Actualizează</h2>
                    <form className="update-form" onSubmit={save}>
                        <label htmlFor="status">Status</label>
                        <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                            {ORDER_STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                        </select>
                        <label htmlFor="note">Notiță internă (opțional)</label>
                        <textarea id="note" rows="3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ex. sunat clientul, AWB 123..., plătit pe 10.12" />
                        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
                            {saving ? 'Se salvează...' : 'Salvează'}
                        </button>
                    </form>
                </div>

                <div className="panel">
                    <h2>Istoric</h2>
                    <ul className="timeline">
                        {events.map((ev) => (
                            <li key={ev.id}>
                                <div className="tl-meta">{ev.createdAt} · {ev.actor || 'site'}</div>
                                {ev.from_status && ev.to_status && (
                                    <div>
                                        <StatusBadge status={ev.from_status}>{statusLabel(ev.from_status)}</StatusBadge> →{' '}
                                        <StatusBadge status={ev.to_status}>{statusLabel(ev.to_status)}</StatusBadge>
                                    </div>
                                )}
                                {ev.note && <div className="pre">{ev.note}</div>}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </>
    );
}
