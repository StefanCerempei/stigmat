<?php
declare(strict_types=1);

function page_head(string $title, ?array $user = null, string $active = ''): void
{
    $flash = function_exists('flash') ? flash() : null;
    ?>
<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title><?= e($title) ?> · STIGMAT CRM</title>
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/crm.css">
</head>
<body>
<?php if ($user): ?>
  <header class="topbar">
    <a href="index.php" class="brand">STIGMAT <span>comenzi</span></a>
    <nav>
      <a href="index.php" class="<?= $active === 'orders' ? 'active' : '' ?>">Comenzi</a>
      <a href="export.php">Export CSV</a>
      <a href="parola.php" class="<?= $active === 'password' ? 'active' : '' ?>">Parola</a>
      <a href="/" target="_blank" rel="noopener">Site</a>
      <form method="post" action="logout.php" class="inline"><?= csrf_field() ?><button type="submit" class="link">Ieșire</button></form>
    </nav>
  </header>
<?php endif; ?>
  <main class="<?= $user ? 'page' : 'page narrow' ?>">
<?php if ($flash): ?>
    <div class="flash"><?= e($flash) ?></div>
<?php endif; ?>
<?php
}

function page_foot(): void
{
    ?>
  </main>
</body>
</html>
<?php
}

function status_badge(string $status): string
{
    return '<span class="badge badge-' . e($status) . '">' . e(status_label($status)) . '</span>';
}
