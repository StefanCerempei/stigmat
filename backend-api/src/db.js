import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { config } from './config.js';

export const pool = mysql.createPool({
    ...config.db,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    timezone: 'Z',
    dateStrings: true
});

// Toate datele se salvează în UTC; le afișăm în ora Moldovei.
pool.on('connection', (conn) => {
    conn.query("SET time_zone = '+00:00'");
});

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');

/** Creează tabelele dacă nu există și contul de administrator, dacă e configurat. */
export async function migrate() {
    const sql = await fs.readFile(schemaPath, 'utf8');
    const statements = sql
        .split(/;\s*(?:\r?\n|$)/)
        .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
        .filter(Boolean);

    for (const statement of statements) {
        await pool.query(statement);
    }

    await ensureAdmin();
}

/** Creează contul de administrator din ADMIN_EMAIL / ADMIN_PASSWORD, doar dacă nu există niciunul. */
async function ensureAdmin() {
    const [rows] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'");
    if (Number(rows[0].c) > 0) return;
    if (!config.adminEmail || !config.adminPassword) {
        console.warn('[stigmat] Nu există cont de administrator. Setează ADMIN_EMAIL și ADMIN_PASSWORD și repornește aplicația.');
        return;
    }
    if (config.adminPassword.length < 10) {
        console.warn('[stigmat] ADMIN_PASSWORD trebuie să aibă minim 10 caractere. Contul nu a fost creat.');
        return;
    }
    const hash = await bcrypt.hash(config.adminPassword, 12);
    await pool.query("INSERT INTO users (email, password_hash, role, created_at) VALUES (?, ?, 'admin', UTC_TIMESTAMP())", [
        config.adminEmail,
        hash
    ]);
    console.log(`[stigmat] Cont de administrator creat: ${config.adminEmail}`);
}
