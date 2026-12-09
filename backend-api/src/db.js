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

    // Coloane adăugate după prima versiune (baze create înainte)
    await addColumnIfMissing('orders', 'format', "VARCHAR(10) NOT NULL DEFAULT 'fizic' AFTER total");
    await addColumnIfMissing('orders', 'currency', "VARCHAR(3) NOT NULL DEFAULT 'RON' AFTER format");
    await addColumnIfMissing('orders', 'payment_status', "VARCHAR(20) NOT NULL DEFAULT 'unpaid' AFTER payment_method");
    await addColumnIfMissing('orders', 'stripe_session_id', 'VARCHAR(255) NULL AFTER payment_status');
    await addColumnIfMissing('orders', 'stripe_payment_intent', 'VARCHAR(255) NULL AFTER stripe_session_id');
    await addColumnIfMissing('orders', 'paid_at', 'DATETIME NULL AFTER stripe_payment_intent');
    await addColumnIfMissing('orders', 'download_token', 'CHAR(43) NULL AFTER paid_at');
    await addColumnIfMissing('orders', 'download_count', 'INT UNSIGNED NOT NULL DEFAULT 0 AFTER download_token');
    await addColumnIfMissing('orders', 'download_expires_at', 'DATETIME NULL AFTER download_count');
    await addIndexIfMissing('orders', 'uq_orders_download_token', 'UNIQUE KEY uq_orders_download_token (download_token)');
    await addIndexIfMissing('orders', 'idx_orders_stripe_session', 'KEY idx_orders_stripe_session (stripe_session_id)');

    await ensureAdmin();
}

/** Migrare simplă pentru baze create înainte de o coloană nouă. */
async function addColumnIfMissing(table, column, definition) {
    const [rows] = await pool.query(
        'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
        [table, column]
    );
    if (rows.length === 0) {
        await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
        console.log(`[stigmat] Coloană adăugată: ${table}.${column}`);
    }
}

async function addIndexIfMissing(table, index, definition) {
    const [rows] = await pool.query(
        'SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?',
        [table, index]
    );
    if (rows.length === 0) {
        await pool.query(`ALTER TABLE \`${table}\` ADD ${definition}`);
        console.log(`[stigmat] Index adăugat: ${table}.${index}`);
    }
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
