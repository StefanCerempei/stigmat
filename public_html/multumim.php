<?php
declare(strict_types=1);
require __DIR__ . '/crm/includes/bootstrap.php';

$nr = (string) ($_GET['nr'] ?? '');
if (!preg_match('/^STG-\d{4}-\d{4,}$/', $nr)) {
    $nr = '';
}

$title = 'Mulțumim pentru comandă';
$heading = 'MULȚUMIM PENTRU COMANDĂ!';
$body = ($nr !== '' ? '<p class="order-number">Numărul comenzii: <strong>' . e($nr) . '</strong></p>' : '')
    . '<p>Am primit comanda ta pentru volumul <i>Stigmat</i>. Te vom contacta în curând la telefon sau pe email pentru confirmare și detaliile de livrare.</p>'
    . '<div class="form-footer"><a class="btn-next" href="index.html">Înapoi pe site</a></div>';
require __DIR__ . '/crm/includes/public_page.php';
