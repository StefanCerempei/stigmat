// Plata cu cardul prin Stripe Checkout (pagina de plată găzduită de Stripe).
// Se activează doar dacă STRIPE_SECRET_KEY e setat.

import Stripe from 'stripe';
import { config } from './config.js';

// STRIPE_API_BASE (doar local, cu NODE_ENV=development): un server Stripe de test, ex. http://localhost:12111 (stripe-mock).
const apiBase = !config.isProduction && process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;

export const stripe = config.stripeSecretKey
    ? new Stripe(
          config.stripeSecretKey,
          apiBase ? { host: apiBase.hostname, port: apiBase.port, protocol: apiBase.protocol.replace(':', '') } : undefined
      )
    : null;

/** Adresa publică a site-ului: APP_URL sau, dacă lipsește, domeniul cererii. */
export function publicBaseUrl(req) {
    return config.appUrl || `${req.protocol}://${req.get('host')}`;
}

/** Creează sesiunea de plată Stripe pentru o comandă și întoarce linkul spre pagina de plată. */
export async function createCheckoutSession(order, baseUrl) {
    const currency = order.currency.toLowerCase();
    const lineItems = [
        {
            quantity: order.quantity,
            price_data: {
                currency,
                unit_amount: order.unit_price * 100,
                product_data: {
                    name: order.format === 'online' ? 'Stigmat – carte online (PDF)' : 'Stigmat – volum de poezii',
                    description: 'Adelina Lungu'
                }
            }
        }
    ];
    if (order.shipping > 0) {
        lineItems.push({
            quantity: 1,
            price_data: { currency, unit_amount: order.shipping * 100, product_data: { name: 'Livrare' } }
        });
    }
    const code = encodeURIComponent(order.code);
    return stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: lineItems,
        customer_email: order.email,
        client_reference_id: order.code,
        metadata: { order_id: String(order.id), order_code: order.code },
        payment_intent_data: { metadata: { order_id: String(order.id), order_code: order.code } },
        locale: 'ro',
        success_url: `${baseUrl}/multumim?nr=${code}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/comanda?anulat=${code}`
    });
}
