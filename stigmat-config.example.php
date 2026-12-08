<?php
/**
 * Model pentru datele de conectare ale CRM-ului.
 *
 * Copiază fișierul pe Hostinger ca `stigmat-config.php` în folderul de DEASUPRA lui
 * public_html (ex. /home/u123456789/domains/stigmat.shop/stigmat-config.php), ca să nu
 * poată fi accesat din browser, și completează datele din hPanel → Baze de date MySQL.
 */
return [
    'db_host' => 'localhost',
    'db_name' => 'u123456789_stigmat',
    'db_user' => 'u123456789_stigmat',
    'db_pass' => 'parola-bazei-de-date',

    // Opțional: primești un email la fiecare comandă nouă.
    'notify_email' => '',
];
