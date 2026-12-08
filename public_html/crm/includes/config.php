<?php
/**
 * Setări implicite pentru CRM.
 *
 * Nu modifica acest fișier pe server: creează alături un fișier
 * `config.local.php` care returnează doar cheile pe care vrei să le schimbi, de ex.:
 *
 *   <?php return ['notify_email' => 'adresa@exemplu.com'];
 *
 * `config.local.php` nu este urcat în git.
 */
return [
    // Unde se salvează baza de date SQLite (folderul trebuie să poată fi scris de PHP).
    'data_dir' => dirname(__DIR__) . '/data',

    'timezone' => 'Europe/Chisinau',

    // Prețul cărții (MDL) și livrarea. Prețul real e calculat pe server, nu în browser.
    'unit_price' => 160,
    'shipping'   => 0,
    'max_quantity' => 50,

    // Dacă e completat, la fiecare comandă nouă se trimite un email aici (prin mail() de pe Hostinger).
    'notify_email' => '',
    'mail_from'    => 'comenzi@stigmat.shop',

    // Protecție anti-spam pentru formular: câte comenzi poate trimite un IP într-un interval.
    'order_rate_limit'  => 5,
    'order_rate_window' => 600, // secunde

    // Login: câte încercări greșite sunt permise într-un interval, per IP.
    'login_max_attempts' => 5,
    'login_window'       => 900, // secunde

    // După cât timp de inactivitate expiră sesiunea în CRM.
    'session_idle' => 8 * 3600,
];
