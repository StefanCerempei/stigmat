<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/layout.php';

$user = require_login();
$error = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $st = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
    $st->execute([$user['id']]);
    $hash = (string) $st->fetchColumn();
    if (!password_verify((string) ($_POST['current'] ?? ''), $hash)) {
        $error = 'Parola actuală nu este corectă.';
    } else {
        $error = password_problem((string) ($_POST['password'] ?? ''), (string) ($_POST['confirm'] ?? ''));
    }
    if ($error === null) {
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash((string) $_POST['password'], PASSWORD_DEFAULT), $user['id']]);
        session_regenerate_id(true);
        flash('Parola a fost schimbată.');
        header('Location: index.php');
        exit;
    }
}

page_head('Schimbă parola', $user, 'password');
?>
    <div class="card form-card">
      <h2>Schimbă parola</h2>
      <?php if ($error): ?><div class="error"><?= e($error) ?></div><?php endif; ?>
      <form method="post">
        <?= csrf_field() ?>
        <label for="current">Parola actuală</label>
        <input id="current" name="current" type="password" required autocomplete="current-password">
        <label for="password">Parola nouă (minim 10 caractere)</label>
        <input id="password" name="password" type="password" required minlength="10" autocomplete="new-password">
        <label for="confirm">Repetă parola nouă</label>
        <input id="confirm" name="confirm" type="password" required minlength="10" autocomplete="new-password">
        <button type="submit" class="btn btn-primary">Salvează</button>
      </form>
    </div>
<?php page_foot();
