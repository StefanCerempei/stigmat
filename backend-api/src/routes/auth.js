import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { setSessionCookie, clearSessionCookie, publicUser, requireAdmin } from '../auth.js';
import { loginSchema, changePasswordSchema, parseBody } from '../validation.js';

const router = Router();

// Limităm încercările ca să nu se poată ghici parola prin forță brută.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Prea multe încercări. Încearcă din nou peste câteva minute.' }
});

// Hash fals folosit când emailul nu există, ca timpul de răspuns să nu dezvăluie conturile existente.
const DUMMY_HASH = bcrypt.hashSync('stigmat-timing-protection', 12);

router.post('/login', authLimiter, async (req, res) => {
    const data = parseBody(loginSchema, req, res);
    if (!data) return;

    const [rows] = await pool.query('SELECT id, email, password_hash, role, session_version FROM users WHERE email = ?', [data.email]);
    const user = rows[0];
    const ok = await bcrypt.compare(data.password, user?.password_hash || DUMMY_HASH);
    if (!user || !ok) {
        return res.status(401).json({ error: 'Email sau parolă greșită.' });
    }

    await pool.query('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
    setSessionCookie(res, user, user.session_version);
    res.json({ user: publicUser(user) });
});

router.post('/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
});

router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
});

/** Schimbarea parolei: celelalte sesiuni deschise (alte dispozitive) se închid. */
router.post('/password', authLimiter, requireAdmin, async (req, res) => {
    const data = parseBody(changePasswordSchema, req, res);
    if (!data) return;

    const [rows] = await pool.query('SELECT password_hash, session_version FROM users WHERE id = ?', [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(data.currentPassword, rows[0].password_hash))) {
        return res.status(400).json({ error: 'Parola actuală nu este corectă.', field: 'currentPassword' });
    }
    const hash = await bcrypt.hash(data.newPassword, 12);
    const nextVersion = rows[0].session_version + 1;
    await pool.query('UPDATE users SET password_hash = ?, session_version = ? WHERE id = ?', [hash, nextVersion, req.user.id]);
    setSessionCookie(res, req.user, nextVersion);
    res.json({ ok: true });
});

export default router;
