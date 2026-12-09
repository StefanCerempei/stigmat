import { z } from 'zod';
import { config } from './config.js';

export const ORDER_STATUSES = ['new', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled'];
export const CARD_PAYMENT = 'Card online';
export const PAYMENT_METHODS = [CARD_PAYMENT, 'Plata la livrare', 'Transfer bancar'];
export const FORMATS = ['fizic', 'online'];

// Aceleași reguli și mesaje ca în formularul de comandă.
const nameField = (message) => z.string().trim().min(1, message).max(80).regex(/^[\p{L} '-]+$/u, message);
const emailField = z.string().trim().toLowerCase().pipe(z.email('Te rugăm să introduci o adresă de email validă')).pipe(z.string().max(255));
const phoneRegex = /^\+?[0-9]{9,15}$/;
const cleanPhone = (v) => String(v ?? '').replace(/[\s\-().]/g, '');

/**
 * Cartea fizică cere telefon, adresă, cantitate și autograf.
 * Cartea online (PDF) cere doar numele și emailul, se plătește doar cu cardul și are cantitatea 1.
 */
export const orderSchema = z
    .object({
        format: z.enum(FORMATS, { message: 'Te rugăm să alegi varianta cărții' }),
        prenume: nameField('Te rugăm să introduci un prenume valid (doar litere)'),
        nume: nameField('Te rugăm să introduci un nume valid (doar litere)'),
        email: emailField,
        telefon: z.string().optional().transform(cleanPhone),
        adresa: z.string().optional().transform((v) => String(v ?? '').trim()),
        cantitate: z.union([z.string(), z.number()]).optional(),
        plata: z.enum(PAYMENT_METHODS, { message: 'Te rugăm să selectezi o metodă de plată' }),
        autograf: z.string().optional(),
        // câmp-capcană pentru roboți: oamenii nu îl văd
        website: z.string().optional()
    })
    .superRefine((d, ctx) => {
        const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
        if (d.format === 'online') {
            if (d.plata !== CARD_PAYMENT) issue('plata', 'Cartea online se plătește cu cardul');
            return;
        }
        if (!phoneRegex.test(d.telefon)) issue('telefon', 'Te rugăm să introduci un număr de telefon valid (9-15 cifre)');
        if (d.adresa.length < 10 || d.adresa.length > 1000) issue('adresa', 'Te rugăm să introduci o adresă completă (minimum 10 caractere)');
        const qty = Number(d.cantitate);
        if (!Number.isInteger(qty) || qty < 1) issue('cantitate', 'Te rugăm să selectezi o cantitate validă');
        else if (qty > config.maxQuantity) issue('cantitate', `Pentru mai mult de ${config.maxQuantity} de exemplare, scrie-ne direct.`);
        if (!['Da', 'Nu'].includes(d.autograf)) issue('autograf', 'Te rugăm să selectezi dacă dorești autograf');
    })
    .transform((d) =>
        d.format === 'online'
            ? { ...d, telefon: '', adresa: '', cantitate: 1, autograf: 'Nu' }
            : { ...d, cantitate: Number(d.cantitate) }
    );

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().min(1, 'Introdu emailul.').max(255),
    password: z.string().min(1, 'Introdu parola.').max(200)
});

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Introdu parola actuală.').max(200),
        newPassword: z.string().min(10, 'Parola nouă trebuie să aibă cel puțin 10 caractere.').max(200),
        confirmPassword: z.string()
    })
    .refine((d) => d.newPassword === d.confirmPassword, { message: 'Parolele nu coincid.', path: ['confirmPassword'] });

export const updateOrderSchema = z.object({
    status: z.enum(ORDER_STATUSES).optional(),
    note: z.string().trim().max(2000).optional()
});

/** Validează corpul cererii; la eroare răspunde 400 cu primul mesaj și toate câmpurile greșite. */
export function parseBody(schema, req, res) {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        const fields = {};
        for (const issue of result.error.issues) {
            const key = issue.path.join('.');
            if (key && !fields[key]) fields[key] = issue.message;
        }
        const first = result.error.issues[0];
        res.status(400).json({ error: first?.message || 'Date invalide.', field: first?.path?.join('.'), fields });
        return null;
    }
    return result.data;
}
