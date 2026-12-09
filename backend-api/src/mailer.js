// Emailuri: alertă la fiecare comandă nouă.
//
// Se activează doar dacă SMTP_HOST, SMTP_USER și SMTP_PASS sunt setate.
// Fără ele, aplicația merge normal, doar că nu trimite emailuri.
//
// Hostinger (domeniu): SMTP_HOST=smtp.hostinger.com SMTP_PORT=465  SMTP_PASS=<parola căsuței de email>
// Gmail (test):        SMTP_HOST=smtp.gmail.com     SMTP_PORT=465  SMTP_PASS=<App Password, 16 caractere>

import nodemailer from 'nodemailer';
import { config } from './config.js';

const host = process.env.SMTP_HOST?.trim();
const user = process.env.SMTP_USER?.trim();
const pass = process.env.SMTP_PASS?.replace(/\s+/g, '');
const port = Number(process.env.SMTP_PORT) || 465;

export const mailEnabled = Boolean(host && user && pass);

const settings = {
    from: process.env.MAIL_FROM?.trim() || (user ? `STIGMAT <${user}>` : null),
    notifyTo: process.env.ORDER_NOTIFY_EMAIL?.trim() || user || null,
    appUrl: config.appUrl || `https://${config.canonicalHost}`
};

const transporter = mailEnabled
    ? nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000
      })
    : null;

/** Verifică la pornire că datele SMTP sunt bune (doar loghează, nu oprește serverul). */
export async function verifyMailer() {
    if (!transporter) {
        console.log('[stigmat] Email dezactivat (lipsesc SMTP_HOST / SMTP_USER / SMTP_PASS).');
        return;
    }
    try {
        await transporter.verify();
        console.log(`[stigmat] Email activ prin ${host}:${port} ca ${user}.`);
    } catch (err) {
        console.error(`[stigmat] Email: conectarea la ${host}:${port} a eșuat — ${err.code || ''} ${err.message}`);
    }
}

/** Alertă pentru comandă nouă. Nu aruncă niciodată: o eroare de email nu strică o comandă salvată. */
export async function sendNewOrderAlert(order) {
    if (!transporter || !settings.notifyTo) return false;
    const link = `\n\nDeschide în CRM: ${settings.appUrl}/admin/comenzi/${order.id}`;
    try {
        await transporter.sendMail({
            from: settings.from,
            to: settings.notifyTo,
            replyTo: order.email,
            subject: `Comandă nouă ${order.code} — ${order.format === 'online' ? 'carte online' : `${order.quantity} × Stigmat`}`,
            text: [
                `Comandă nouă pe stigmat.shop: ${order.code}`,
                '',
                `Client: ${order.first_name} ${order.last_name}`,
                `Telefon: ${order.phone}`,
                `Email: ${order.email}`,
                `Adresă: ${order.address}`,
                `Varianta: ${order.format === 'online' ? 'online (PDF)' : 'fizică'}`,
                `Cantitate: ${order.quantity}`,
                `Plată: ${order.payment_method}`,
                `Autograf: ${order.autograph}`,
                `Total: ${order.total} ${order.currency}`
            ].join('\n') + link
        });
        return true;
    } catch (err) {
        console.error(`[stigmat] Emailul pentru comanda ${order.code} nu a plecat: ${err.message}`);
        return false;
    }
}

/** Clientul care a cumpărat cartea online primește linkul de descărcare. Nu aruncă niciodată. */
export async function sendEbookEmail(order) {
    if (!transporter || !order.download_token) return false;
    const link = `${settings.appUrl}/api/download/${order.download_token}`;
    try {
        await transporter.sendMail({
            from: settings.from,
            to: order.email,
            subject: 'Cartea ta „Stigmat” – link de descărcare',
            text: [
                `Bună, ${order.first_name}!`,
                '',
                'Îți mulțumim că ai cumpărat volumul „Stigmat”. Cartea în format PDF se descarcă de aici:',
                link,
                '',
                `Linkul e valabil ${config.downloadDays} de zile și pentru maximum ${config.maxDownloads} descărcări.`,
                `Numărul comenzii: ${order.code}`,
                '',
                'Lectură plăcută,',
                'Adelina Lungu'
            ].join('\n')
        });
        return true;
    } catch (err) {
        console.error(`[stigmat] Emailul cu cartea pentru ${order.code} nu a plecat: ${err.message}`);
        return false;
    }
}
