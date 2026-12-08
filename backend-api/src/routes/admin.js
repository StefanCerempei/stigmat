// CRM: comenzile, doar pentru administrator.
import { Router } from 'express';
import { pool } from '../db.js';
import { requireAdmin } from '../auth.js';
import { ORDER_STATUSES, updateOrderSchema, parseBody } from '../validation.js';
import { formatDateTime } from '../time.js';
import { config } from '../config.js';

const router = Router();
router.use(requireAdmin);

const STATUS_LABELS = {
    new: 'Nouă',
    confirmed: 'Confirmată',
    paid: 'Achitată',
    shipped: 'Expediată',
    delivered: 'Livrată',
    cancelled: 'Anulată'
};

const PAGE_SIZE = 50;

/** GET /api/admin/orders?status=&q=&page= — lista, numărul pe statusuri și statistici. */
router.get('/orders', async (req, res) => {
    const status = ORDER_STATUSES.includes(req.query.status) ? req.query.status : '';
    const q = String(req.query.q || '').trim().slice(0, 100);
    const where = [];
    const params = [];
    if (status) {
        where.push('status = ?');
        params.push(status);
    }
    if (q) {
        const like = `%${q.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
        where.push(
            "(code LIKE ? OR CONCAT(first_name, ' ', last_name) LIKE ? OR CONCAT(last_name, ' ', first_name) LIKE ? OR phone LIKE ? OR email LIKE ?)"
        );
        params.push(like, like, like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${whereSql}`, params);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number.parseInt(req.query.page, 10) || 1), pages);
    const [orders] = await pool.query(
        `SELECT id, code, first_name, last_name, phone, email, quantity, total, currency, format, payment_method, payment_status, autograph, status, created_at
         FROM orders ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
        [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
    );

    const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    const [countRows] = await pool.query('SELECT status, COUNT(*) AS c FROM orders GROUP BY status');
    for (const row of countRows) counts[row.status] = Number(row.c);
    const [[stats]] = await pool.query(
        `SELECT COALESCE(SUM(CASE WHEN format = 'fizic' THEN quantity ELSE 0 END), 0) AS books,
                COALESCE(SUM(CASE WHEN format = 'online' THEN quantity ELSE 0 END), 0) AS ebooks,
                COALESCE(SUM(total), 0) AS amount
         FROM orders WHERE status <> 'cancelled' AND payment_status NOT IN ('pending', 'failed')`
    );

    res.json({
        orders: orders.map((o) => ({ ...o, createdAt: formatDateTime(o.created_at) })),
        page,
        pages,
        total: Number(total),
        counts,
        stats: { books: Number(stats.books), ebooks: Number(stats.ebooks), amount: Number(stats.amount), currency: config.currency }
    });
});

/** GET /api/admin/orders/export.csv — toate comenzile, pentru Excel. */
router.get('/orders/export.csv', async (_req, res) => {
    const [rows] = await pool.query('SELECT * FROM orders ORDER BY id DESC');
    const cell = (v) => {
        let s = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // Excel nu interpretează valoarea ca formulă
        return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = ['Nr. comandă', 'Data', 'Status', 'Varianta', 'Prenume', 'Nume', 'Telefon', 'Email', 'Adresă', 'Cantitate', 'Preț/buc', 'Livrare', 'Total', 'Monedă', 'Metodă de plată', 'Plată', 'Autograf'];
    const PAYMENT_LABELS = { unpaid: 'neîncasată', pending: 'în așteptare', paid: 'plătită', failed: 'eșuată' };
    const lines = [
        header,
        ...rows.map((o) => [
            o.code, formatDateTime(o.created_at), STATUS_LABELS[o.status], o.format === 'online' ? 'online (PDF)' : 'fizică', o.first_name,
            o.last_name, o.phone, o.email, o.address, o.quantity, o.unit_price, o.shipping, o.total, o.currency, o.payment_method,
            PAYMENT_LABELS[o.payment_status] || o.payment_status, o.autograph
        ])
    ].map((r) => r.map(cell).join(';'));
    const date = new Date().toISOString().slice(0, 10);
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="comenzi-stigmat-${date}.csv"`);
    res.send('﻿' + lines.join('\r\n') + '\r\n'); // BOM: Excel afișează corect diacriticele
});

async function loadOrder(id) {
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    return rows[0] || null;
}

const orderId = (req) => (/^\d+$/.test(req.params.id) ? Number(req.params.id) : null);

/** GET /api/admin/orders/:id — comanda, istoricul și vecinii (pentru navigare). */
router.get('/orders/:id', async (req, res) => {
    const id = orderId(req);
    const order = id && (await loadOrder(id));
    if (!order) return res.status(404).json({ error: 'Comanda nu există.' });

    const [events] = await pool.query('SELECT * FROM order_events WHERE order_id = ? ORDER BY id DESC', [id]);
    const [[prev]] = await pool.query('SELECT id FROM orders WHERE id < ? ORDER BY id DESC LIMIT 1', [id]);
    const [[next]] = await pool.query('SELECT id FROM orders WHERE id > ? ORDER BY id ASC LIMIT 1', [id]);
    const { ip, user_agent, download_token, ...rest } = order; // eslint-disable-line no-unused-vars
    res.json({
        order: {
            ...rest,
            createdAt: formatDateTime(order.created_at),
            paidAt: formatDateTime(order.paid_at),
            downloadExpiresAt: formatDateTime(order.download_expires_at),
            hasDownload: Boolean(download_token),
            maxDownloads: config.maxDownloads
        },
        events: events.map((e) => ({ ...e, createdAt: formatDateTime(e.created_at) })),
        prevId: prev?.id ?? null,
        nextId: next?.id ?? null
    });
});

/** PATCH /api/admin/orders/:id — { status?, note? }. Fiecare schimbare intră în istoric. */
router.patch('/orders/:id', async (req, res) => {
    const id = orderId(req);
    const order = id && (await loadOrder(id));
    if (!order) return res.status(404).json({ error: 'Comanda nu există.' });
    const data = parseBody(updateOrderSchema, req, res);
    if (!data) return;

    const newStatus = data.status ?? order.status;
    const changed = newStatus !== order.status;
    const note = data.note || null;
    if (!changed && !note) return res.json({ ok: true, changed: false });

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        if (changed) await conn.query('UPDATE orders SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [newStatus, id]);
        await conn.query(
            'INSERT INTO order_events (order_id, actor, from_status, to_status, note, created_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())',
            [id, req.user.email, changed ? order.status : null, changed ? newStatus : null, note]
        );
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
    res.json({ ok: true, changed, status: newStatus });
});

export default router;
