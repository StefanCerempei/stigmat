<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

set_exception_handler(static function (Throwable $ex): void {
    error_log('Stigmat CRM: ' . $ex->getMessage());
    http_response_code(500);
    header('Content-Type: text/html; charset=UTF-8');
    $hint = $ex instanceof PDOException
        ? 'Nu mă pot conecta la baza de date. Verifică datele din stigmat-config.php.'
        : $ex->getMessage();
    echo '<!DOCTYPE html><meta charset="UTF-8"><title>Eroare CRM</title>'
        . '<body style="font-family:sans-serif;background:#f9edef;color:#5b1823;padding:3rem">'
        . '<h1>CRM-ul nu poate porni</h1><p>' . e($hint) . '</p></body>';
});

function start_admin_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('STIGMATCRM');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/crm/',
        'secure'   => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    header('Cache-Control: no-store');

    $idle = (int) cfg('session_idle');
    if (isset($_SESSION['last_seen']) && time() - $_SESSION['last_seen'] > $idle) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['last_seen'] = time();
}

function has_users(): bool
{
    return (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
}

function current_user(): ?array
{
    start_admin_session();
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $st = db()->prepare('SELECT id, username FROM users WHERE id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}

function require_login(): array
{
    $user = current_user();
    if ($user === null) {
        header('Location: ' . (has_users() ? 'login.php' : 'setup.php'));
        exit;
    }
    return $user;
}

function login_user(array $user): void
{
    start_admin_session();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    db()->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')->execute([now(), $user['id']]);
}

function logout_user(): void
{
    start_admin_session();
    $_SESSION = [];
    session_regenerate_id(true);
    session_destroy();
}

function csrf_token(): string
{
    start_admin_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function check_csrf(): void
{
    $sent = (string) ($_POST['csrf'] ?? '');
    if ($sent === '' || !hash_equals(csrf_token(), $sent)) {
        http_response_code(400);
        exit('Sesiunea a expirat. Reîncarcă pagina și încearcă din nou.');
    }
}

function flash(?string $message = null): ?string
{
    start_admin_session();
    if ($message !== null) {
        $_SESSION['flash'] = $message;
        return null;
    }
    $msg = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $msg;
}

function password_problem(string $password, string $confirm): ?string
{
    if (mb_strlen($password) < 10) {
        return 'Parola trebuie să aibă cel puțin 10 caractere.';
    }
    if ($password !== $confirm) {
        return 'Parolele nu coincid.';
    }
    return null;
}
