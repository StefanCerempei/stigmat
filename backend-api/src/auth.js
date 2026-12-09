import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { pool } from './db.js';

export const SESSION_COOKIE = 'stigmat_session';

const cookieOptions = () => ({
    httpOnly: true, // JavaScript-ul din pagină nu poate citi cookie-ul (protecție XSS)
    secure: config.isProduction, // doar prin HTTPS în producție
    sameSite: 'lax',
    path: '/'
});

/**
 * `sessionVersion` crește la fiecare schimbare de parolă;
 * sesiunile emise cu o versiune mai veche nu mai sunt acceptate.
 */
export function setSessionCookie(res, user, sessionVersion = 0) {
    const token = jwt.sign({ sub: String(user.id), role: user.role, sv: sessionVersion }, config.jwtSecret, {
        expiresIn: `${config.sessionHours}h`
    });
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: config.sessionHours * 60 * 60 * 1000 });
}

export function clearSessionCookie(res) {
    res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export function publicUser(row) {
    return { id: row.id, email: row.email, role: row.role };
}

/** Atașează req.user dacă există o sesiune validă. Nu blochează cererea. */
export async function loadUser(req, _res, next) {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token || !config.jwtSecret) return next();
    try {
        const payload = jwt.verify(token, config.jwtSecret);
        // Citim din DB la fiecare cerere: un cont șters pierde accesul imediat.
        const [rows] = await pool.query('SELECT id, email, role, session_version FROM users WHERE id = ?', [Number(payload.sub)]);
        const row = rows[0];
        if (row && (payload.sv ?? 0) === row.session_version) {
            req.user = publicUser(row);
            req.sessionVersion = row.session_version;
        }
    } catch {
        // token invalid sau expirat: tratat ca neautentificat
    }
    next();
}

export function requireAdmin(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Trebuie să intri în cont.' });
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Acces doar pentru administrator.' });
    next();
}
