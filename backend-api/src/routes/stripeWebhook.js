// Webhook Stripe: confirmă plata chiar dacă clientul închide pagina înainte să se întoarcă pe site.
// Endpoint: https://<domeniu>/api/stripe/webhook — evenimente: checkout.session.completed, checkout.session.async_payment_succeeded
import express, { Router } from 'express';
import { config } from '../config.js';
import { stripe } from '../stripe.js';
import { markOrderPaid } from '../payments.js';

const router = Router();

// Stripe semnează corpul brut al cererii, deci aici nu folosim express.json().
router.post('/', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
    if (!stripe || !config.stripeWebhookSecret) return res.status(503).json({ error: 'Stripe nu este configurat.' });
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), config.stripeWebhookSecret);
    } catch (err) {
        console.warn('[stigmat] Webhook Stripe respins (semnătură invalidă):', err.message);
        return res.status(400).json({ error: 'Semnătură invalidă.' });
    }

    if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
        const session = event.data.object;
        const orderId = Number(session.metadata?.order_id);
        if (orderId && session.payment_status === 'paid') {
            await markOrderPaid(orderId, session);
        }
    }
    res.json({ received: true });
});

export default router;
