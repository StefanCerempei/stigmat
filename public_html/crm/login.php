<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/layout.php';

if (!has_users()) {
    header('Location: setup.php');
    exit;
}
if (current_user()) {
    header('Location: index.php');
    exit;
}

$error = null;
$username = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if (recent_attempts('login', (int) cfg('login_window')) >= (int) cfg('login_max_attempts')) {
        $error = 'Prea multe încercări greșite. Încearcă din nou peste 15 minute.';
    } else {
        $st = db()->prepare('SELECT id, password_hash FROM users WHERE username = ?');
        $st->execute([$username]);
        $user = $st->fetch();
        if ($user && password_verify($password, $user['password_hash'])) {
            clear_attempts('login');
            if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
                db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
                    ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
            }
            login_user($user);
            header('Location: index.php');
            exit;
        }
        record_attempt('login');
        $error = 'Utilizator sau parolă greșită.';
    }
}

page_head('Autentificare');
?>
    <div class="card auth-card">
      <h1 class="brand-big">STIGMAT</h1>
      <h2>Intră în CRM</h2>
      <?php if ($error): ?><div class="error"><?= e($error) ?></div><?php endif; ?>
      <form method="post">
        <?= csrf_field() ?>
        <label for="username">Utilizator</label>
        <input id="username" name="username" value="<?= e($username) ?>" required autocomplete="username" autofocus>
        <label for="password">Parolă</label>
        <input id="password" name="password" type="password" required autocomplete="current-password">
        <button type="submit" class="btn btn-primary btn-block">Intră</button>
      </form>
    </div>
<?php page_foot();
