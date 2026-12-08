<?php
declare(strict_types=1);

const ORDER_STATUSES = [
    'noua'       => 'Nouă',
    'confirmata' => 'Confirmată',
    'achitata'   => 'Achitată',
    'expediata'  => 'Expediată',
    'livrata'    => 'Livrată',
    'anulata'    => 'Anulată',
];

const PAYMENT_METHODS = ['Transfer bancar', 'Plată online', 'Plata la livrare'];

function cfg(string $key)
{
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/config.php';
        $local = __DIR__ . '/config.local.php';
        if (is_file($local)) {
            $config = array_replace($config, (array) require $local);
        }
    }
    return $config[$key] ?? null;
}

date_default_timezone_set((string) cfg('timezone'));

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $dir = (string) cfg('data_dir');
    if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
        throw new RuntimeException('Nu pot crea folderul pentru date: ' . $dir);
    }
    $pdo = new PDO('sqlite:' . $dir . '/stigmat.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 5000');
    migrate($pdo);
    return $pdo;
}

function migrate(PDO $pdo): void
{
    $pdo->exec(<<<SQL
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            number TEXT UNIQUE,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            address TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            unit_price INTEGER NOT NULL,
            shipping INTEGER NOT NULL,
            total INTEGER NOT NULL,
            payment_method TEXT NOT NULL,
            autograph TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'noua',
            ip TEXT,
            user_agent TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
        CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

        CREATE TABLE IF NOT EXISTS order_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL,
            username TEXT,
            from_status TEXT,
            to_status TEXT,
            note TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL,
            last_login_at TEXT
        );

        CREATE TABLE IF NOT EXISTS attempts (
            kind TEXT NOT NULL,
            ip TEXT NOT NULL,
            at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_attempts ON attempts(kind, ip, at);
    SQL);
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function e($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '');
}

/** Numără încercările recente (login greșit / comenzi) pentru un IP. */
function recent_attempts(string $kind, int $window): int
{
    $pdo = db();
    $pdo->prepare('DELETE FROM attempts WHERE at < ?')->execute([time() - 86400]);
    $st = $pdo->prepare('SELECT COUNT(*) FROM attempts WHERE kind = ? AND ip = ? AND at >= ?');
    $st->execute([$kind, client_ip(), time() - $window]);
    return (int) $st->fetchColumn();
}

function record_attempt(string $kind): void
{
    db()->prepare('INSERT INTO attempts (kind, ip, at) VALUES (?, ?, ?)')->execute([$kind, client_ip(), time()]);
}

function clear_attempts(string $kind): void
{
    db()->prepare('DELETE FROM attempts WHERE kind = ? AND ip = ?')->execute([$kind, client_ip()]);
}

function status_label(string $status): string
{
    return ORDER_STATUSES[$status] ?? $status;
}

function money(int $amount): string
{
    return number_format($amount, 0, ',', ' ') . ' mdl';
}

function format_date(string $dt): string
{
    $ts = strtotime($dt);
    return $ts ? date('d.m.Y H:i', $ts) : $dt;
}
