import { z } from 'zod';
import { config } from './config.js';

export const ORDER_STATUSES = ['new', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled'];
export const PAYMENT_METHODS = ['Transfer bancar', 'Plată online', 'Plata la livrare'];

// Aceleași reguli și mesaje ca în formularul de comandă.
const nameField = (message) => z.string().trim().min(1, message).max(80).regex(/^[\p{L} '-]+$/u, message);
const emailField = z.string().trim().toLowerCase().pipe(z.email('Te rugăm să introduci o adresă de email validă')).pipe(z.string().max(255));

export const orderSchema = z.object({
    prenume: nameField('Te rugăm să introduci un prenume valid (doar litere)'),
    nume: nameField('Te rugăm să introduci un nume valid (doar litere)'),
    email: emailField,
    telefon: z
        .string()
        .transform((v) => v.replace(/[\s\-().]/g, ''))
        .pipe(z.string().regex(/^\+?[0-9]{9,15}$/, 'Te rugăm să introduci un număr de telefon valid (9-15 cifre)')),
    adresa: z.string().trim().min(10, 'Te rugăm să introduci o adresă completă (minimum 10 caractere)').max(1000),
    cantitate: z.coerce
        .number({ message: 'Te rugăm să selectezi o cantitate validă' })
        .int('Te rugăm să selectezi o cantitate validă')
        .min(1, 'Te rugăm să selectezi o cantitate validă')
        .max(config.maxQuantity, `Pentru mai mult de ${config.maxQuantity} de exemplare, scrie-ne direct.`),
    plata: z.enum(PAYMENT_METHODS, { message: 'Te rugăm să selectezi o metodă de plată' }),
    autograf: z.enum(['Da', 'Nu'], { message: 'Te rugăm să selectezi dacă dorești autograf' }),
    // câmp-capcană pentru roboți: oamenii nu îl văd
    website: z.string().optional()
});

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
