// Configurația aplicației, citită din variabilele de mediu.
// Pe Hostinger le setezi în hPanel → aplicația Node.js → Environment variables.
// Local le pui în backend-api/.env (vezi .env.example).
//
// Dacă lipsește ceva, serverul NU se oprește: pornește în „mod de diagnostic”,
// iar /api/health arată ce variabile lipsesc (doar numele, niciodată valorile).

// Implicit producție. Doar local, cu NODE_ENV=development în .env, se relaxează regulile.
const isProduction = process.env.NODE_ENV !== 'development';

export const configProblems = [];

function read(name, { fallbackForDev } = {}) {
    const value = process.env[name];
    if (value && value.trim() !== '') return value.trim();
    if (!isProduction && fallbackForDev !== undefined) return fallbackForDev;
    configProblems.push(`${name} is missing`);
    return null;
}

const jwtSecret = read('JWT_SECRET', { fallbackForDev: 'dev-only-secret-change-me-dev-only-secret' });
if (jwtSecret && jwtSecret.length < 32) {
    configProblems.push('JWT_SECRET must be at least 32 characters');
}

export const config = {
    isProduction,
    port: Number(process.env.PORT) || 3000,

    db: {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: read('DB_USER'),
        password: process.env.DB_PASSWORD ?? '',
        database: read('DB_NAME')
    },

    // Cheie lungă și aleatorie (minim 32 de caractere) pentru semnarea sesiunilor.
    jwtSecret: jwtSecret && jwtSecret.length >= 32 ? jwtSecret : null,
    sessionHours: Number(process.env.SESSION_HOURS) || 12,

    // Contul de administrator creat automat la prima pornire (dacă nu există niciunul).
    adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() || null,
    adminPassword: process.env.ADMIN_PASSWORD || null,

    // Prețuri în MDL. Totalul se calculează mereu pe server.
    bookPrice: Number(process.env.BOOK_PRICE) || 160,
    shippingPrice: Number(process.env.SHIPPING_PRICE) || 0,
    maxQuantity: 50,

    // Fusul orar în care afișăm datele (în baza de date se salvează în UTC).
    timezone: 'Europe/Chisinau',

    // www.stigmat.shop → stigmat.shop
    canonicalHost: process.env.CANONICAL_HOST?.trim() || 'stigmat.shop'
};

if (isProduction && !process.env.DB_PASSWORD) {
    configProblems.push('DB_PASSWORD is missing');
}

export const configOk = configProblems.length === 0;
