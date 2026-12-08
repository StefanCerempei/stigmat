# stigmat.shop

Site-ul pentru volumul de poezii **Stigmat** (Adelina Lungu) + un mic CRM pentru comenzi.

Folderul `public_html/` este exact ce se urcă în `public_html` pe Hostinger.

## Ce e nou față de site-ul vechi

- Designul paginilor `index.html` și `comanda.html` a rămas neschimbat.
- Formularul de comandă nu mai trimite la Formspree, ci la `comanda.php`, care salvează comanda în baza de date MySQL și duce clientul la `multumim.php` (pagină de confirmare cu numărul comenzii, în același stil).
- `/crm/` – zona de administrare, protejată cu utilizator și parolă:
  - lista comenzilor, cu filtru pe status și căutare (nume, telefon, email, nr. comandă);
  - pagina comenzii: datele clientului, totalul, schimbarea statusului, notițe interne și istoric;
  - statusuri: Nouă → Confirmată → Achitată → Expediată → Livrată (sau Anulată);
  - export CSV (se deschide în Excel cu diacritice);
  - schimbarea parolei.

## Instalare pe Hostinger (MySQL)

1. **Creează baza de date.** În hPanel → *Baze de date* → *Baze de date MySQL*, creează o bază nouă
   (ex. `u123456789_stigmat`), cu un utilizator și o parolă. Notează cele trei valori.
2. **Pune datele de conectare în afara site-ului.** Copiază `stigmat-config.example.php` din repo
   ca `stigmat-config.php` în folderul de **deasupra** lui `public_html`
   (în File Manager: `domains/stigmat.shop/stigmat-config.php`) și completează numele bazei,
   utilizatorul și parola. Fișierul nu e în git și nu poate fi deschis din browser.
   Dacă nu poți scrie acolo, același fișier poate sta în `public_html/crm/includes/config.local.php`
   (folder blocat prin `.htaccess`).
3. **Urcă site-ul.** Copiază tot conținutul din `public_html/` în `public_html` pe Hostinger.
4. **Creează contul de administrator imediat.** Deschide `https://stigmat.shop/crm/`.
   Tabelele se creează singure la prima accesare (sau le poți importa din `db/schema.sql` în phpMyAdmin),
   apoi îți apare pagina de creare a contului. Pagina apare doar până există un cont, apoi se închide.
5. (Opțional) Ca să primești email la fiecare comandă nouă, adaugă în `stigmat-config.php`
   `'notify_email' => 'adresa-ta@exemplu.com'`.

Cerințe: PHP 7.4+ cu `pdo_mysql` (activ implicit pe Hostinger) și o bază MySQL/MariaDB.
Backup: hPanel → *Baze de date* → phpMyAdmin → *Export*, sau butonul *Export CSV* din CRM.

## Rulare locală

```bash
cd public_html
php -S localhost:8000
```

Ai nevoie de un MySQL/MariaDB local și de `public_html/crm/includes/config.local.php` cu datele lui
(același format ca `stigmat-config.example.php`). Apoi deschide http://localhost:8000/comanda.html
și http://localhost:8000/crm/.
