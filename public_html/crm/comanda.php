<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/layout.php';

$user = require_login();
$pdo = db();
$id = (int) ($_GET['id'] ?? 0);

$load = static function () use ($pdo, $id) {
    $st = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch();
};
$order = $load();
if (!$order) {
    http_response_code(404);
    page_head('Comandă inexistentă', $user, 'orders');
    echo '<div class="card"><p class="empty">Comanda nu există. <a href="index.php">Înapoi la comenzi</a></p></div>';
    page_foot();
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $newStatus = (string) ($_POST['status'] ?? $order['status']);
    $note = trim((string) ($_POST['note'] ?? ''));
    if (!isset(ORDER_STATUSES[$newStatus])) {
        $newStatus = $order['status'];
    }
    $note = mb_substr($note, 0, 2000);
    $changed = $newStatus !== $order['status'];
    if ($changed || $note !== '') {
        $ts = now();
        $pdo->beginTransaction();
        if ($changed) {
            $pdo->prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')->execute([$newStatus, $ts, $id]);
        }
        $pdo->prepare('INSERT INTO order_events (order_id, created_at, username, from_status, to_status, note) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$id, $ts, $user['username'], $changed ? $order['status'] : null, $changed ? $newStatus : null, $note !== '' ? $note : null]);
        $pdo->commit();
        flash($changed ? 'Status schimbat în „' . status_label($newStatus) . '”.' : 'Notița a fost adăugată.');
    }
    header('Location: comanda.php?id=' . $id);
    exit;
}

$st = $pdo->prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY id DESC');
$st->execute([$id]);
$events = $st->fetchAll();

// Navigare rapidă între comenzi.
$prev = $pdo->query('SELECT id FROM orders WHERE id < ' . $id . ' ORDER BY id DESC LIMIT 1')->fetchColumn();
$next = $pdo->query('SELECT id FROM orders WHERE id > ' . $id . ' ORDER BY id ASC LIMIT 1')->fetchColumn();

page_head('Comanda ' . $order['number'], $user, 'orders');
?>
    <div class="detail-head">
      <a href="index.php" class="back">‹ Toate comenzile</a>
      <div class="detail-nav">
        <?php if ($next): ?><a href="comanda.php?id=<?= (int) $next ?>">‹ Mai nouă</a><?php endif; ?>
        <?php if ($prev): ?><a href="comanda.php?id=<?= (int) $prev ?>">Mai veche ›</a><?php endif; ?>
      </div>
    </div>

    <div class="detail-title">
      <h1><?= e($order['number']) ?></h1>
      <?= status_badge($order['status']) ?>
      <span class="muted">plasată pe <?= e(format_date($order['created_at'])) ?></span>
    </div>

    <div class="detail-grid">
      <div class="card">
        <h2>Client</h2>
        <dl>
          <dt>Nume</dt><dd><?= e($order['first_name'] . ' ' . $order['last_name']) ?></dd>
          <dt>Telefon</dt><dd><a href="tel:<?= e($order['phone']) ?>"><?= e($order['phone']) ?></a></dd>
          <dt>Email</dt><dd><a href="mailto:<?= e($order['email']) ?>?subject=<?= rawurlencode('Comanda ' . $order['number'] . ' – Stigmat') ?>"><?= e($order['email']) ?></a></dd>
          <dt>Adresă de livrare</dt><dd class="pre"><?= e($order['address']) ?></dd>
        </dl>
      </div>

      <div class="card">
        <h2>Comandă</h2>
        <dl>
          <dt>Cantitate</dt><dd><?= (int) $order['quantity'] ?> × <?= e(money((int) $order['unit_price'])) ?></dd>
          <dt>Livrare</dt><dd><?= (int) $order['shipping'] === 0 ? 'Gratuită' : e(money((int) $order['shipping'])) ?></dd>
          <dt>Total</dt><dd class="total"><?= e(money((int) $order['total'])) ?></dd>
          <dt>Metodă de plată</dt><dd><?= e($order['payment_method']) ?></dd>
          <dt>Autograf</dt><dd><?= e($order['autograph']) ?></dd>
        </dl>
      </div>

      <div class="card">
        <h2>Actualizează</h2>
        <form method="post" class="update-form">
          <?= csrf_field() ?>
          <label for="status">Status</label>
          <select id="status" name="status">
            <?php foreach (ORDER_STATUSES as $key => $label): ?>
              <option value="<?= e($key) ?>" <?= $key === $order['status'] ? 'selected' : '' ?>><?= e($label) ?></option>
            <?php endforeach; ?>
          </select>
          <label for="note">Notiță internă (opțional)</label>
          <textarea id="note" name="note" rows="3" placeholder="ex. sunat clientul, AWB 123..., plătit pe 10.12"></textarea>
          <button type="submit" class="btn btn-primary btn-block">Salvează</button>
        </form>
      </div>

      <div class="card">
        <h2>Istoric</h2>
        <ul class="timeline">
          <?php foreach ($events as $ev): ?>
            <li>
              <div class="tl-meta"><?= e(format_date($ev['created_at'])) ?> · <?= e($ev['username'] ?? 'site') ?></div>
              <?php if ($ev['to_status'] && $ev['from_status']): ?>
                <div><?= status_badge($ev['from_status']) ?> → <?= status_badge($ev['to_status']) ?></div>
              <?php endif; ?>
              <?php if ($ev['note']): ?><div class="pre"><?= e($ev['note']) ?></div><?php endif; ?>
            </li>
          <?php endforeach; ?>
        </ul>
      </div>
    </div>
<?php page_foot();
