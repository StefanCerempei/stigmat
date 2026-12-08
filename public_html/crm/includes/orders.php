<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

/**
 * Validează datele trimise din comanda.html. Numele câmpurilor sunt cele din formular
 * (Prenume, Nume, Email, Telefon, Adresa, Cantitate, Metodă de plată, Autograf).
 * PHP transformă spațiile din numele câmpurilor în "_", de aceea citim ambele variante.
 *
 * @return array{0: array<string,mixed>, 1: array<string,string>} [date curate, erori]
 */
function validate_order_input(array $in): array
{
    $get = static function (string ...$keys) use ($in): string {
        foreach ($keys as $k) {
            if (isset($in[$k]) && is_string($in[$k])) {
                return trim($in[$k]);
            }
        }
        return '';
    };

    $data = [
        'first_name'     => $get('Prenume'),
        'last_name'      => $get('Nume'),
        'email'          => $get('Email'),
        'phone'          => preg_replace('/[\s\-().]/', '', $get('Telefon')),
        'address'        => $get('Adresa'),
        'quantity'       => $get('Cantitate'),
        'payment_method' => $get('Metodă_de_plată', 'Metodă de plată', 'Metoda_de_plata', 'plata'),
        'autograph'      => $get('Autograf'),
    ];

    $errors = [];
    $namePattern = '/^[\p{L} \'\-]{1,80}$/u';
    if (!preg_match($namePattern, $data['first_name'])) {
        $errors['first_name'] = 'Prenume invalid (doar litere).';
    }
    if (!preg_match($namePattern, $data['last_name'])) {
        $errors['last_name'] = 'Nume invalid (doar litere).';
    }
    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL) || mb_strlen($data['email']) > 190) {
        $errors['email'] = 'Adresă de email invalidă.';
    }
    if (!preg_match('/^\+?[0-9]{9,15}$/', $data['phone'])) {
        $errors['phone'] = 'Număr de telefon invalid (9-15 cifre).';
    }
    $addrLen = mb_strlen($data['address']);
    if ($addrLen < 10 || $addrLen > 1000) {
        $errors['address'] = 'Adresa trebuie să aibă cel puțin 10 caractere.';
    }
    $qty = filter_var($data['quantity'], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1, 'max_range' => (int) cfg('max_quantity')],
    ]);
    if ($qty === false) {
        $errors['quantity'] = 'Cantitate invalidă.';
    } else {
        $data['quantity'] = $qty;
    }
    if (!in_array($data['payment_method'], PAYMENT_METHODS, true)) {
        $errors['payment_method'] = 'Alege o metodă de plată.';
    }
    if (!in_array($data['autograph'], ['Da', 'Nu'], true)) {
        $errors['autograph'] = 'Alege dacă dorești autograf.';
    }

    return [$data, $errors];
}

/** Salvează comanda și întoarce numărul ei (ex. STG-2026-0007). */
function create_order(array $data): array
{
    $pdo = db();
    $unit = (int) cfg('unit_price');
    $shipping = (int) cfg('shipping');
    $total = $unit * (int) $data['quantity'] + $shipping;
    $ts = now();

    $pdo->beginTransaction();
    $st = $pdo->prepare(
        'INSERT INTO orders (created_at, updated_at, first_name, last_name, email, phone, address, quantity,
            unit_price, shipping, total, payment_method, autograph, status, ip, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'noua\', ?, ?)'
    );
    $st->execute([
        $ts, $ts, $data['first_name'], $data['last_name'], $data['email'], $data['phone'], $data['address'],
        $data['quantity'], $unit, $shipping, $total, $data['payment_method'], $data['autograph'],
        client_ip(), mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
    ]);
    $id = (int) $pdo->lastInsertId();
    $number = sprintf('STG-%s-%04d', date('Y'), $id);
    $pdo->prepare('UPDATE orders SET number = ? WHERE id = ?')->execute([$number, $id]);
    $pdo->prepare('INSERT INTO order_events (order_id, created_at, username, from_status, to_status, note) VALUES (?, ?, NULL, NULL, \'noua\', \'Comandă plasată pe site\')')
        ->execute([$id, $ts]);
    $pdo->commit();

    return ['id' => $id, 'number' => $number, 'total' => $total];
}

function notify_new_order(array $data, array $order): void
{
    $to = trim((string) cfg('notify_email'));
    if ($to === '') {
        return;
    }
    $lines = [
        'Comandă nouă pe stigmat.shop: ' . $order['number'],
        '',
        'Client: ' . $data['first_name'] . ' ' . $data['last_name'],
        'Telefon: ' . $data['phone'],
        'Email: ' . $data['email'],
        'Adresă: ' . $data['address'],
        'Cantitate: ' . $data['quantity'],
        'Plată: ' . $data['payment_method'],
        'Autograf: ' . $data['autograph'],
        'Total: ' . money($order['total']),
    ];
    $headers = [
        'From: STIGMAT <' . cfg('mail_from') . '>',
        'Reply-To: ' . $data['email'],
        'Content-Type: text/plain; charset=UTF-8',
    ];
    $subject = '=?UTF-8?B?' . base64_encode('Comandă nouă ' . $order['number']) . '?=';
    @mail($to, $subject, implode("\n", $lines), implode("\r\n", $headers));
}
