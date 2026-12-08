// Punctul de pornire al aplicației STIGMAT.
// Servește API-ul (/api/...) și site-ul React compilat (frontend-client/dist)
// de pe același domeniu, deci nu e nevoie de CORS și cookie-ul de sesiune e sigur.

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config, configOk, configProblems } from './src/config.js';
import { pool, migrate } from './src/db.js';
import { loadUser } from './src/auth.js';
import { mailEnabled, verifyMailer } from './src/mailer.js';
import authRoutes from './src/routes/auth.js';
import orderRoutes from './src/routes/orders.js';
import adminRoutes from './src/routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../frontend-client/dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Hostinger rulează aplicația în spatele unui proxy

app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                'script-src': ["'self'"],
                // Fonturile site-ului vin de la Google Fonts, ca pe site-ul vechi
                'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                'font-src': ["'self'", 'https://fonts.gstatic.com'],
                'img-src': ["'self'", 'data:']
            }
        },
        crossOriginEmbedderPolicy: false
    })
);

// www.stigmat.shop → stigmat.shop (ca în .htaccess-ul site-ului vechi)
app.use((req, res, next) => {
    if (req.hostname === `www.${config.canonicalHost}`) {
        return res.redirect(301, `https://${config.canonicalHost}${req.originalUrl}`);
    }
    next();
});

app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
app.use('/api', loadUser);

let dbError = null;

app.get('/api/health', async (_req, res) => {
    if (!configOk) {
        return res.status(503).json({ ok: false, problems: configProblems });
    }
    try {
        await pool.query('SELECT 1');
        dbError = null;
        res.json({ ok: true, db: 'connected', email: mailEnabled });
    } catch (err) {
        dbError = err.code || 'UNKNOWN';
        console.error(`[stigmat] Health: baza de date nu răspunde (${dbError}) la ${config.db.host}:${config.db.port}`);
        res.status(503).json({ ok: false, db: 'unreachable', error: dbError });
    }
});

// Dacă lipsesc setări obligatorii, restul API-ului răspunde clar cu 503 în loc să cadă serverul.
app.use('/api', (_req, res, next) => {
    if (configOk) return next();
    res.status(503).json({ error: 'Comenzile nu sunt disponibile momentan. Te rugăm să încerci mai târziu.' });
});

app.use('/api/auth', authRoutes);
app.use('/api', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta API nu există.' }));

// Adresele site-ului vechi rămân valabile
app.get('/comanda.html', (_req, res) => res.redirect(301, '/comanda'));
app.get('/index.html', (_req, res) => res.redirect(301, '/'));

// Site-ul React
const APP_ROUTES = [/^\/$/, /^\/comanda\/?$/, /^\/multumim\/?$/, /^\/admin(\/.*)?$/];

if (fs.existsSync(distDir)) {
    app.use(
        express.static(distDir, {
            index: false,
            setHeaders(res, filePath) {
                if (filePath.includes(`${path.sep}assets${path.sep}`)) {
                    res.set('Cache-Control', 'public, max-age=31536000, immutable');
                }
            }
        })
    );
    const indexFile = path.join(distDir, 'index.html');
    app.get(/.*/, (req, res) => {
        const known = APP_ROUTES.some((r) => r.test(req.path));
        if (req.path.startsWith('/admin')) res.set('X-Robots-Tag', 'noindex, nofollow');
        res.set('Cache-Control', 'no-cache');
        res.status(known ? 200 : 404).sendFile(indexFile);
    });
} else {
    app.get('/', (_req, res) => res.send('API-ul STIGMAT rulează. Frontend-ul nu e construit (lipsește frontend-client/dist). Rulează npm run build.'));
}

// Eroare neașteptată: o logăm, dar nu trimitem detalii interne la client.
app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invalid.' });
    console.error('[stigmat] Eroare:', err);
    res.status(500).json({ error: 'A apărut o eroare pe server. Te rugăm să încerci din nou.' });
});

if (!configOk) {
    console.error('[stigmat] Configurare incompletă:', configProblems.join('; '));
} else
    try {
        await migrate();
        console.log('[stigmat] Baza de date este pregătită.');
    } catch (err) {
        console.error('[stigmat] Nu mă pot conecta la baza de date. Verifică DB_HOST / DB_USER / DB_PASSWORD / DB_NAME.');
        console.error(err.message);
    }

verifyMailer();

app.listen(config.port, () => {
    console.log(`[stigmat] Server pornit pe portul ${config.port}`);
});
