<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/layout.php';

$user = require_login();
$pdo = db();

$status = (string) ($_GET['status'] ?? '');
if ($status !== '' && !isset(ORDER_STATUSES[$status])) {
    $status = '';
}
$q = trim((string) ($_GET['q'] ?? ''));
$perPage = 50;
$page = max(1, (int) ($_GET['p'] ?? 1));

$where = [];
$params = [];
if ($status !== '') {
    $where[] = 'status = ?';
    $params[] = $status;
}
if ($q !== '') {
    $where[] = "(number LIKE ? ESCAPE '\\' OR first_name || ' ' || last_name LIKE ? ESCAPE '\\'
        OR last_name || ' ' || first_name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')";
    $like = '%' . addcslashes($q, '%_\\') . '%';
    array_push($params, $like, $like, $like, $like, $like);
}
$whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$st = $pdo->prepare("SELECT COUNT(*) FROM orders $whereSql");
$st->execute($params);
$total = (int) $st->fetchColumn();
$pages = max(1, (int) ceil($total / $perPage));
$page = min($page, $pages);

$st = $pdo->prepare("SELECT * FROM orders $whereSql ORDER BY id DESC LIMIT $perPage OFFSET " . (($page - 1) * $perPage));
$st->execute($params);
$orders = $st->fetchAll();

$counts = array_fill_keys(array_keys(ORDER_STATUSES), 0);
foreach ($pdo->query('SELECT status, COUNT(*) c FROM orders GROUP BY status') as $row) {
    $counts[$row['status']] = (int) $row['c'];
}
$all = array_sum($counts);
$stats = $pdo->query("SELECT COALESCE(SUM(quantity),0) books, COALESCE(SUM(total),0) amount
    FROM orders WHERE status <> 'anulata'")->fetch();
$toShip = $counts['confirmata'] + $counts['achitata'];

$link = static function (array $over) use ($status, $q): string {
    $p = array_filter(array_merge(['status' => $status, 'q' => $q], $over), static fn($v) => $v !== '' && $v !== null);
    return 'index.php' . ($p ? '?' . http_build_query($p) : '');
};

page_head('Comenzi', $user, 'orders');
?>
    <section class="stats">
      <div class="stat"><span class="stat-num"><?= $counts['noua'] ?></span><span class="stat-label">comenzi noi</span></div>
      <div class="stat"><span class="stat-num"><?= $toShip ?></span><span class="stat-label">de expediat</span></div>
      <div class="stat"><span class="stat-num"><?= (int) $stats['books'] ?></span><span class="stat-label">exemplare comandate</span></div>
      <div class="stat"><span class="stat-num"><?= e(money((int) $stats['amount'])) ?></span><span class="stat-label">valoare (fără anulate)</span></div>
    </section>

    <div class="card">
      <div class="toolbar">
        <div class="chips">
          <a href="<?= e($link(['status' => '', 'p' => null])) ?>" class="chip <?= $status === '' ? 'active' : '' ?>">Toate <span><?= $all ?></span></a>
          <?php foreach (ORDER_STATUSES as $key => $label): ?>
            <a href="<?= e($link(['status' => $key, 'p' => null])) ?>" class="chip chip-<?= e($key) ?> <?= $status === $key ? 'active' : '' ?>"><?= e($label) ?> <span><?= $counts[$key] ?></span></a>
          <?php endforeach; ?>
        </div>
        <form method="get" class="search">
          <?php if ($status !== ''): ?><input type="hidden" name="status" value="<?= e($status) ?>"><?php endif; ?>
          <input type="search" name="q" value="<?= e($q) ?>" placeholder="Caută nume, telefon, email, nr.">
          <button type="submit" class="btn btn-primary">Caută</button>
        </form>
      </div>

      <?php if (!$orders): ?>
        <p class="empty"><?= $all === 0 ? 'Încă nu a venit nicio comandă. Când cineva completează formularul de pe site, comanda apare aici.' : 'Nicio comandă nu se potrivește filtrului.' ?></p>
      <?php else: ?>
        <div class="table-wrap">
          <table class="orders">
            <thead>
              <tr><th>Nr.</th><th>Data</th><th>Client</th><th>Telefon</th><th class="num">Buc.</th><th class="num">Total</th><th>Plată</th><th>Autograf</th><th>Status</th></tr>
            </thead>
            <tbody>
            <?php foreach ($orders as $o): $url = 'comanda.php?id=' . (int) $o['id']; ?>
              <tr class="row-link" data-href="<?= e($url) ?>">
                <td><a href="<?= e($url) ?>" class="order-no"><?= e($o['number']) ?></a></td>
                <td class="nowrap"><?= e(format_date($o['created_at'])) ?></td>
                <td><?= e($o['first_name'] . ' ' . $o['last_name']) ?></td>
                <td class="nowrap"><a href="tel:<?= e($o['phone']) ?>"><?= e($o['phone']) ?></a></td>
                <td class="num"><?= (int) $o['quantity'] ?></td>
                <td class="num nowrap"><?= e(money((int) $o['total'])) ?></td>
                <td><?= e($o['payment_method']) ?></td>
                <td><?= e($o['autograph']) ?></td>
                <td><?= status_badge($o['status']) ?></td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        </div>
        <?php if ($pages > 1): ?>
          <nav class="pager">
            <?php if ($page > 1): ?><a href="<?= e($link(['p' => $page - 1])) ?>">‹ Înapoi</a><?php endif; ?>
            <span>Pagina <?= $page ?> din <?= $pages ?></span>
            <?php if ($page < $pages): ?><a href="<?= e($link(['p' => $page + 1])) ?>">Înainte ›</a><?php endif; ?>
          </nav>
        <?php endif; ?>
      <?php endif; ?>
    </div>
    <script>
      document.querySelectorAll('.row-link').forEach(function (row) {
        row.addEventListener('click', function (e) {
          if (e.target.closest('a')) return;
          window.location = row.dataset.href;
        });
      });
    </script>
<?php page_foot();
