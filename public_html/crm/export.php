<?php
declare(strict_types=1);
require __DIR__ . '/includes/auth.php';

require_login();

$filename = 'comenzi-stigmat-' . date('Y-m-d') . '.csv';
header('Content-Type: text/csv; charset=UTF-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');

$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF"); // BOM, ca Excel să afișeze corect diacriticele
fputcsv($out, ['Nr. comandă', 'Data', 'Status', 'Prenume', 'Nume', 'Telefon', 'Email', 'Adresă',
    'Cantitate', 'Preț/buc', 'Livrare', 'Total', 'Plată', 'Autograf'], ';');

$safe = static function ($v): string {
    $v = (string) $v;
    // Previne interpretarea ca formulă în Excel.
    return preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;
};

$rows = db()->query('SELECT * FROM orders ORDER BY id DESC');
foreach ($rows as $o) {
    fputcsv($out, array_map($safe, [
        $o['number'], format_date($o['created_at']), status_label($o['status']), $o['first_name'], $o['last_name'],
        $o['phone'], $o['email'], $o['address'], $o['quantity'], $o['unit_price'], $o['shipping'], $o['total'],
        $o['payment_method'], $o['autograph'],
    ]), ';');
}
fclose($out);
