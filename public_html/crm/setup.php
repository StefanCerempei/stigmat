<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/layout.php';

start_admin_session();
// Pagina funcționează doar cât timp nu există niciun cont.
if (has_users()) {
    header('Location: login.php');
    exit;
}

$error = null;
$username = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');
    $confirm = (string) ($_POST['confirm'] ?? '');
    if (!preg_match('/^[A-Za-z0-9._-]{3,40}$/', $username)) {
        $error = 'Utilizatorul poate conține 3-40 de litere, cifre, punct, minus sau underscore.';
    } else {
        $error = password_problem($password, $confirm);
    }
    if ($error === null) {
        $pdo = db();
        $pdo->beginTransaction();
        if ((int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() === 0) {
            $pdo->prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
                ->execute([$username, password_hash($password, PASSWORD_DEFAULT), now()]);
            $id = (int) $pdo->lastInsertId();
            $pdo->commit();
            login_user(['id' => $id]);
            flash('Contul a fost creat. Bine ai venit!');
            header('Location: index.php');
            exit;
        }
        $pdo->rollBack();
        header('Location: login.php');
        exit;
    }
}

page_head('Configurare');
?>
    <div class="card auth-card">
      <h1 class="brand-big">STIGMAT</h1>
      <h2>Creează contul de administrator</h2>
      <p class="muted">Pasul acesta apare o singură dată. După ce creezi contul, pagina se închide.</p>
      <?php if ($error): ?><div class="error"><?= e($error) ?></div><?php endif; ?>
      <form method="post" autocomplete="off">
        <?= csrf_field() ?>
        <label for="username">Utilizator</label>
        <input id="username" name="username" value="<?= e($username) ?>" required>
        <label for="password">Parolă (minim 10 caractere)</label>
        <input id="password" name="password" type="password" required minlength="10" autocomplete="new-password">
        <label for="confirm">Repetă parola</label>
        <input id="confirm" name="confirm" type="password" required minlength="10" autocomplete="new-password">
        <button type="submit" class="btn btn-primary btn-block">Creează contul</button>
      </form>
    </div>
<?php page_foot();
