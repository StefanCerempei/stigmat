# stigmat.shop

Site-ul pentru volumul de poezii **Stigmat** (Adelina Lungu) + un mic CRM pentru comenzi.

Folderul `public_html/` este exact ce se urcă în `public_html` pe Hostinger.

## Ce e nou față de site-ul vechi

- Designul paginilor `index.html` și `comanda.html` a rămas neschimbat.
- Formularul de comandă nu mai trimite la Formspree, ci la `comanda.php`, care salvează comanda în baza de date și duce clientul la `multumim.php` (pagină de confirmare cu numărul comenzii, în același stil).
- `/crm/` – zona de administrare, protejată cu utilizator și parolă:
  - lista comenzilor, cu filtru pe status și căutare (nume, telefon, email, nr. comandă);
  - pagina comenzii: datele clientului, totalul, schimbarea statusului, notițe interne și istoric;
  - statusuri: Nouă → Confirmată → Achitată → Expediată → Livrată (sau Anulată);
  - export CSV (se deschide în Excel cu diacritice);
  - schimbarea parolei.

## Instalare pe Hostinger

1. Urcă tot conținutul din `public_html/` în `public_html` pe Hostinger (File Manager sau FTP).
2. **Imediat după**, deschide `https://stigmat.shop/crm/` și creează contul de administrator.
   Pagina de creare a contului apare doar până când există un cont, apoi se închide.
3. (Opțional) Ca să primești email la fiecare comandă nouă, creează fișierul
   `public_html/crm/includes/config.local.php`:

   ```php
   <?php
   return ['notify_email' => 'adresa-ta@exemplu.com'];
   ```

Cerințe: PHP 7.4+ cu extensia `pdo_sqlite` (activă implicit pe Hostinger). Nu e nevoie de MySQL:
comenzile se salvează în `public_html/crm/data/stigmat.sqlite`, folder blocat pentru acces din browser
prin `.htaccess`. Fă din când în când o copie a acestui fișier (sau un export CSV).

## Rulare locală

```bash
cd public_html
php -S localhost:8000
```

Apoi deschide http://localhost:8000/comanda.html și http://localhost:8000/crm/.
