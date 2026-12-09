// Comenzile trimise din formularul de pe site (public, fără cont), plata cu cardul și descărcarea cărții online.
import fs from 'node:fs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { config } from '../config.js';
import { orderSchema, parseBody, CARD_PAYMENT } from '../validation.js';
import { sendNewOrderAlert } from '../mailer.js';
import { stripe, createCheckoutSession, publicBaseUrl } from '../stripe.js';
import { markOrderPaid } from '../payments.js';
import { ebookAvailable, ebookPath, downloadUrl } from '../downloads.js';

const router = Router();

const orderLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Ai trimis deja mai multe comenzi în ultimele minute. Te rugăm să încerci puțin mai târziu.' }
});

/** Prețurile și opțiunile de pe site; formularul le afișează din aceeași sursă cu care se calculează totalul. */
router.get('/pricing', (_req, res) => {
    res.json({
        bookPrice: config.bookPrice,
        ebookPrice: config.ebookPrice,
        shippingPrice: config.shippingPrice,
        currency: config.currency,
        cardPayments: Boolean(stripe),
        ebookAvailable: Boolean(stripe) && ebookAvailable()
    });
});

router.post('/orders', orderLimiter, async (req, res) => {
    const data = parseBody(orderSchema, req, res);
    if (!data) return;
    // Robot (a completat câmpul ascuns): răspundem normal, dar nu salvăm nimic.
    if (data.website) return res.status(201).json({ code: null });

    const card = data.plata === CARD_PAYMENT;
    if (card && !stripe) {
        return res.status(400).json({ error: 'Plata cu cardul nu este disponibilă momentan.', fields: { plata: 'Plata cu cardul nu este disponibilă momentan' } });
    }
    if (data.format === 'online' && !ebookAvailable()) {
        return res.status(400).json({ error: 'Cartea online nu este disponibilă momentan.', fields: { format: 'Cartea online nu este disponibilă momentan' } });
    }

    const online = data.format === 'online';
    const unitPrice = online ? config.ebookPrice : config.bookPrice;
    const shipping = online ? 0 : config.shippingPrice;
    const total = unitPrice * data.cantitate + shipping;
    const ip = (req.ip || '').replace(/^::ffff:/, '').slice(0, 45);

    const conn = await pool.getConnection();
    let order;
    try {
        await conn.beginTransaction();
        const [result] = await conn.query(
            `INSERT INTO orders (first_name, last_name, email, phone, address, quantity, unit_price, shipping, total, format, currency,
                payment_method, payment_status, autograph, status, ip, user_agent, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
            [data.prenume, data.nume, data.email, data.telefon, data.adresa, data.cantitate, unitPrice, shipping, total, data.format,
                config.currency, data.plata, card ? 'pending' : 'unpaid', data.autograf, ip, String(req.get('user-agent') || '').slice(0, 255)]
        );
        const id = result.insertId;
        const code = `STG-${new Date().getUTCFullYear()}-${String(id).padStart(4, '0')}`;
        await conn.query('UPDATE orders SET code = ? WHERE id = ?', [code, id]);
        await conn.query(
            "INSERT INTO order_events (order_id, actor, to_status, note, created_at) VALUES (?, NULL, 'new', ?, UTC_TIMESTAMP())",
            [id, card ? 'Comandă plasată pe site, în așteptarea plății cu cardul' : 'Comandă plasată pe site']
        );
        await conn.commit();
        [[order]] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }

    if (!card) {
        sendNewOrderAlert(order); // în fundal: clientul nu așteaptă emailul
        return res.status(201).json({ code: order.code, total });
    }

    // Plata cu cardul: trimitem clientul pe pagina de plată Stripe.
    try {
        const session = await createCheckoutSession(order, publicBaseUrl(req));
        await pool.query('UPDATE orders SET stripe_session_id = ? WHERE id = ?', [session.id, order.id]);
        sendNewOrderAlert(order);
        res.status(201).json({ code: order.code, total, checkoutUrl: session.url });
    } catch (err) {
        console.error(`[stigmat] Stripe: sesiunea de plată pentru ${order.code} a eșuat:`, err.message);
        await pool.query("UPDATE orders SET payment_status = 'failed' WHERE id = ?", [order.id]);
        res.status(502).json({ error: 'Plata cu cardul nu a putut fi pornită. Te rugăm să încerci din nou.' });
    }
});

/**
 * GET /api/orders/:code/payment?session_id=... — pagina de mulțumire verifică plata la întoarcerea de pe Stripe.
 * Linkul de descărcare se arată doar cui are session_id-ul primit de la Stripe.
 */
router.get('/orders/:code/payment', async (req, res) => {
    const sessionId = String(req.query.session_id || '');
    const [[order]] = await pool.query('SELECT * FROM orders WHERE code = ?', [String(req.params.code)]);
    if (!order || !sessionId || order.stripe_session_id !== sessionId) {
        return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }
    let current = order;
    if (order.payment_status !== 'paid' && stripe) {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === 'paid') current = await markOrderPaid(order.id, session);
    }
    const paid = current.payment_status === 'paid';
    res.json({
        code: current.code,
        format: current.format,
        paid,
        downloadUrl: paid && current.format === 'online' && current.download_token
            ? downloadUrl(publicBaseUrl(req), current.download_token)
            : null,
        downloadDays: config.downloadDays,
        maxDownloads: config.maxDownloads
    });
});

/** GET /api/download/:token — PDF-ul cărții, doar pentru comenzile online plătite, în limitele linkului. */
router.get('/download/:token', async (req, res) => {
    const token = String(req.params.token);
    const fail = (status, message) =>
        res.status(status).type('html').send(`<!DOCTYPE html><meta charset="UTF-8"><title>STIGMAT</title>
<body style="font-family:sans-serif;background:#f9edef;color:#5b1823;text-align:center;padding:15vh 1rem">
<h1 style="font-weight:400;letter-spacing:4px">STIGMAT</h1><p>${message}</p><p><a href="/" style="color:#5b1823">Înapoi pe site</a></p></body>`);

    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return fail(404, 'Linkul de descărcare nu este valid.');
    const [[order]] = await pool.query(
        "SELECT id, code, download_count, download_expires_at < UTC_TIMESTAMP() AS expired FROM orders WHERE download_token = ? AND format = 'online' AND payment_status = 'paid'",
        [token]
    );
    if (!order) return fail(404, 'Linkul de descărcare nu este valid.');
    if (order.expired) return fail(410, 'Linkul de descărcare a expirat. Scrie-ne și îți trimitem unul nou.');
    if (order.download_count >= config.maxDownloads) return fail(410, 'Ai atins numărul maxim de descărcări. Scrie-ne dacă ai nevoie de ajutor.');
    const file = ebookPath();
    if (!fs.existsSync(file)) {
        console.error(`[stigmat] PDF-ul cărții lipsește: ${file}`);
        return fail(503, 'Fișierul nu este disponibil momentan. Te rugăm să încerci puțin mai târziu.');
    }

    await pool.query('UPDATE orders SET download_count = download_count + 1 WHERE id = ?', [order.id]);
    res.set('Cache-Control', 'private, no-store');
    res.set('X-Robots-Tag', 'noindex');
    res.download(file, 'Stigmat - Adelina Lungu.pdf');
});

export default router;
