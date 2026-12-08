<?php
/**
 * Primește comenzile trimise din comanda.html și le salvează în CRM (/crm/).
 */
declare(strict_types=1);
require __DIR__ . '/crm/includes/orders.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: comanda.html');
    exit;
}

// Câmp ascuns pe care doar roboții îl completează.
if (trim((string) ($_POST['website'] ?? '')) !== '') {
    header('Location: multumim.php', true, 303);
    exit;
}

$errors = [];
try {
    if (recent_attempts('order', (int) cfg('order_rate_window')) >= (int) cfg('order_rate_limit')) {
        $errors[] = 'Ai trimis deja mai multe comenzi în ultimele minute. Te rugăm să încerci puțin mai târziu sau să ne scrii direct.';
    } else {
        [$data, $fieldErrors] = validate_order_input($_POST);
        $errors = array_values($fieldErrors);
        if (!$errors) {
            $order = create_order($data);
            record_attempt('order');
            notify_new_order($data, $order);
            header('Location: multumim.php?nr=' . rawurlencode($order['number']), true, 303);
            exit;
        }
    }
} catch (Throwable $ex) {
    error_log('Stigmat order error: ' . $ex->getMessage());
    $errors = ['A apărut o eroare tehnică și comanda nu a fost salvată. Te rugăm să încerci din nou peste câteva minute.'];
}

http_response_code(422);
$title = 'Comanda nu a fost trimisă';
$heading = 'Verifică datele comenzii';
$body = '<ul class="errors">' . implode('', array_map(static fn($m) => '<li>' . e($m) . '</li>', $errors)) . '</ul>'
    . '<div class="form-footer"><button type="button" class="btn-next" onclick="history.back()">Înapoi la formular</button></div>';
require __DIR__ . '/crm/includes/public_page.php';
