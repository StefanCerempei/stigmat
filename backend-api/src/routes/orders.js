// Comenzile trimise din formularul de pe site (public, fără cont).
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { config } from '../config.js';
import { orderSchema, parseBody } from '../validation.js';
import { sendNewOrderAlert } from '../mailer.js';

const router = Router();

const orderLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Ai trimis deja mai multe comenzi în ultimele minute. Te rugăm să încerci puțin mai târziu.' }
});

/** Prețul de pe site; formularul îl afișează din aceeași sursă. */
router.get('/pricing', (_req, res) => {
    res.json({ bookPrice: config.bookPrice, shippingPrice: config.shippingPrice });
});

router.post('/orders', orderLimiter, async (req, res) => {
    const data = parseBody(orderSchema, req, res);
    if (!data) return;
    // Robot (a completat câmpul ascuns): răspundem normal, dar nu salvăm nimic.
    if (data.website) return res.status(201).json({ code: null });

    const unitPrice = config.bookPrice;
    const shipping = config.shippingPrice;
    const total = unitPrice * data.cantitate + shipping;
    const ip = (req.ip || '').replace(/^::ffff:/, '').slice(0, 45);

    const conn = await pool.getConnection();
    let order;
    try {
        await conn.beginTransaction();
        const [result] = await conn.query(
            `INSERT INTO orders (first_name, last_name, email, phone, address, quantity, unit_price, shipping, total,
                payment_method, autograph, status, ip, user_agent, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
            [data.prenume, data.nume, data.email, data.telefon, data.adresa, data.cantitate, unitPrice, shipping, total,
                data.plata, data.autograf, ip, String(req.get('user-agent') || '').slice(0, 255)]
        );
        const id = result.insertId;
        const code = `STG-${new Date().getUTCFullYear()}-${String(id).padStart(4, '0')}`;
        await conn.query('UPDATE orders SET code = ? WHERE id = ?', [code, id]);
        await conn.query(
            "INSERT INTO order_events (order_id, actor, to_status, note, created_at) VALUES (?, NULL, 'new', 'Comandă plasată pe site', UTC_TIMESTAMP())",
            [id]
        );
        await conn.commit();
        order = { id, code, first_name: data.prenume, last_name: data.nume, email: data.email, phone: data.telefon,
            address: data.adresa, quantity: data.cantitate, payment_method: data.plata, autograph: data.autograf, total };
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }

    sendNewOrderAlert(order); // în fundal: clientul nu așteaptă emailul
    res.status(201).json({ code: order.code, total });
});

export default router;
