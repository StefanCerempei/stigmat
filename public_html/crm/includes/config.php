<?php
/**
 * Setări implicite pentru CRM.
 *
 * Nu pune parole în acest fișier. Creează pe server fișierul `stigmat-config.php`
 * în folderul de deasupra lui public_html (în afara site-ului), care returnează doar
 * cheile pe care vrei să le schimbi. Model: stigmat-config.example.php din repo.
 * Alternativ, același conținut poate sta în `crm/includes/config.local.php`.
 * Niciunul din aceste fișiere nu e urcat în git.
 */
return [
    // Baza de date MySQL (Hostinger → hPanel → Baze de date MySQL).
    // NU completa parola aici: pune-o în stigmat-config.php (vezi README).
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => '',
    'db_user' => '',
    'db_pass' => '',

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
