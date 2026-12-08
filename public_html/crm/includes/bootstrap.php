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
        // Datele de conectare: întâi în afara public_html (recomandat), apoi lângă config.php.
        foreach ([dirname(__DIR__, 3) . '/stigmat-config.php', __DIR__ . '/config.local.php'] as $local) {
            if (is_file($local)) {
                $config = array_replace($config, (array) require $local);
                break;
            }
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
    if ((string) cfg('db_name') === '' || (string) cfg('db_user') === '') {
        throw new RuntimeException('Lipsesc datele de conectare la baza de date (vezi README: stigmat-config.php).');
    }
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        cfg('db_host'), (int) cfg('db_port'), cfg('db_name'));
    $pdo = new PDO($dsn, (string) cfg('db_user'), (string) cfg('db_pass'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET time_zone = '" . date('P') . "'");
    if (!$pdo->query("SHOW TABLES LIKE 'attempts'")->fetchColumn()) {
        migrate($pdo);
    }
    return $pdo;
}

/** Creează tabelele la prima rulare (aceeași schemă ca db/schema.sql). */
function migrate(PDO $pdo): void
{
    $sql = (string) file_get_contents(__DIR__ . '/schema.sql');
    $sql = preg_replace('/^\s*--.*$/m', '', $sql);
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
        $pdo->exec($statement);
    }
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
