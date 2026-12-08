// Marcarea unei comenzi ca plătite (din webhook-ul Stripe sau la întoarcerea clientului de pe pagina de plată).
import { pool } from './db.js';
import { config } from './config.js';
import { newDownloadToken } from './downloads.js';
import { sendEbookEmail } from './mailer.js';

/**
 * Idempotent: dacă și webhook-ul, și pagina de mulțumire confirmă aceeași plată, efectul se aplică o singură dată.
 * Întoarce comanda actualizată.
 */
export async function markOrderPaid(orderId, session) {
    const conn = await pool.getConnection();
    let order;
    let justPaid = false;
    try {
        await conn.beginTransaction();
        const [[row]] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
        if (!row) throw new Error(`Comanda ${orderId} nu există`);
        if (row.stripe_session_id && session.id !== row.stripe_session_id) {
            throw new Error(`Sesiunea Stripe ${session.id} nu aparține comenzii ${row.code}`);
        }
        order = row;
        if (row.payment_status !== 'paid') {
            justPaid = true;
            const token = row.format === 'online' ? newDownloadToken() : null;
            // Cartea online e livrată odată cu plata (linkul de descărcare); cea fizică trece la „Achitată”.
            const nextStatus = row.status === 'new' ? (row.format === 'online' ? 'delivered' : 'paid') : row.status;
            const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || null;
            await conn.query(
                `UPDATE orders SET payment_status = 'paid', paid_at = UTC_TIMESTAMP(), stripe_payment_intent = ?,
                    status = ?,
                    download_token = COALESCE(download_token, ?),
                    download_expires_at = IF(? IS NULL, download_expires_at, UTC_TIMESTAMP() + INTERVAL ? DAY),
                    updated_at = UTC_TIMESTAMP()
                 WHERE id = ?`,
                [paymentIntent, nextStatus, token, token, config.downloadDays, orderId]
            );
            await conn.query(
                `INSERT INTO order_events (order_id, actor, from_status, to_status, note, created_at)
                 VALUES (?, 'Stripe', ?, ?, ?, UTC_TIMESTAMP())`,
                [orderId, nextStatus !== row.status ? row.status : null, nextStatus !== row.status ? nextStatus : null,
                    `Plată cu cardul confirmată (${row.total} ${row.currency})`]
            );
            [[order]] = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
        }
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
    if (justPaid && order.format === 'online') sendEbookEmail(order);
    return order;
}
