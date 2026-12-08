# STIGMAT

Site-ul volumului de poezii **Stigmat** (Adelina Lungu) și CRM-ul în care ajung comenzile.
Aceeași tehnologie ca `delivery_app`:

- **frontend-client/** – React 18 + Vite + React Router. Paginile site-ului (`/`, `/comanda`, `/multumim`)
  au exact designul vechi (CSS-ul original, neschimbat), iar CRM-ul e la `/admin`.
- **backend-api/** – Node.js + Express 5, MySQL (`mysql2`), sesiune cu JWT în cookie httpOnly, `bcryptjs`,
  validare cu `zod`, `helmet`, `express-rate-limit`, email opțional prin `nodemailer`.

Express servește și API-ul (`/api/...`), și site-ul React compilat (`frontend-client/dist`), de pe același domeniu.

## Ce face

- Formularul de comandă: cartea **fizică** sau **online (PDF)**, 50 lei (din `BOOK_PRICE` / `EBOOK_PRICE`).
  Serverul validează datele, calculează totalul (prețul nu se ia din browser), salvează comanda în MySQL
  și o numerotează (`STG-2026-0001`).
- **Plata cu cardul prin Stripe Checkout.** Cartea online se plătește doar cu cardul; cea fizică și ramburs sau transfer.
  Plata se confirmă prin webhook (`/api/stripe/webhook`) și la întoarcerea clientului pe pagina de mulțumire.
- **Cartea online:** după plată, clientul primește un link unic de descărcare (pe pagină și pe email), valabil
  30 de zile / 10 descărcări. PDF-ul stă în `backend-api/private/` (nu e public și **nu e în git**).
- Anti-spam: câmp ascuns pentru roboți și maxim 5 comenzi / 10 minute de pe același IP.
- **CRM (`/admin`)**, doar cu login:
  - lista comenzilor, cu filtre pe status, căutare (nume, telefon, email, nr.) și statistici;
  - pagina comenzii: datele clientului, totalul, schimbarea statusului, notițe interne și istoric;
  - statusuri: Nouă → Confirmată → Achitată → Expediată → Livrată (sau Anulată);
  - export CSV pentru Excel și schimbarea parolei.
- Adresele vechi merg în continuare: `/comanda.html` → `/comanda`, `www.stigmat.shop` → `stigmat.shop`.

## Pornire locală

Ai nevoie de Node.js 20+ și un MySQL/MariaDB local.

```bash
npm install                                     # instalează și frontend-client
cp backend-api/.env.example backend-api/.env    # completează DB_*, ADMIN_EMAIL, ADMIN_PASSWORD
npm run dev
```

`npm run dev` pornește împreună API-ul (http://localhost:3000) și site-ul (http://localhost:5173).
Deschide http://localhost:5173 pentru site și http://localhost:5173/admin pentru CRM.
La prima pornire, tabelele se creează singure, iar contul de administrator se face din `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Separat: `npm run dev:api` și `npm run dev:web`.

## Publicare pe Hostinger

1. **Baza de date:** hPanel → *Baze de date* → *Baze de date MySQL*: creează o bază, un utilizator și o parolă.
2. **Aplicația Node.js:** hPanel → *Websites* → *Add website* → *Node.js Apps*, din GitHub (branch `main`)
   sau prin încărcarea unei arhive. La *Build and output settings*:
   - Framework: **Express** (sau Other)
   - Node.js: **20.x** sau mai nou
   - Entry file: `backend-api/index.cjs`
   - Build command: `npm run build` dacă poți alege una; altfel lasă cum e.

   Site-ul React se construiește singur: `npm install` rulează automat build-ul (`scripts/postinstall.js`),
   iar dacă `frontend-client/dist` tot lipsește când pornește serverul, serverul face build-ul la pornire
   (~1 minut, timp în care vizitatorii văd „Site-ul se pregătește”).
3. **Environment variables** (în aceeași pagină): `DB_HOST` (de obicei `localhost`), `DB_NAME`, `DB_USER`,
   `DB_PASSWORD`, `JWT_SECRET` (minim 32 de caractere), `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
   Opțional: `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `ORDER_NOTIFY_EMAIL`, `APP_URL`, ca să primești email la fiecare comandă.
   Lista completă e în `backend-api/.env.example`. Nu seta `NODE_ENV=development` pe server.
4. **Deploy.** Verifică apoi `https://stigmat.shop/api/health`: trebuie să arate `"ok": true, "db": "connected"`.
   Dacă lipsește o variabilă, aici apare numele ei.
5. Intră la `https://stigmat.shop/admin` cu emailul și parola din pasul 3, apoi schimbă parola din *Parola*.

Comenzile vechi din Formspree nu se mută automat; CRM-ul începe cu comenzile noi.

## Stripe

1. Cont pe [dashboard.stripe.com](https://dashboard.stripe.com). Lasă activ **Test mode** până verifici totul.
2. *Developers → API keys*: copiază **Secret key** (`sk_test_...`) în `STRIPE_SECRET_KEY`.
3. *Developers → Webhooks → Add endpoint*: URL `https://<domeniu>/api/stripe/webhook`, evenimente
   `checkout.session.completed` și `checkout.session.async_payment_succeeded`. Copiază **Signing secret**
   (`whsec_...`) în `STRIPE_WEBHOOK_SECRET`.
4. Setează `APP_URL` (ex. `https://stigmat.shop`) și repornește aplicația. `/api/health` trebuie să arate
   `"stripe": true, "stripeWebhook": true, "ebook": true`.
5. Test cu cardul `4242 4242 4242 4242`, orice dată viitoare și orice CVC.
6. Pentru plăți reale: activează contul în Stripe, apoi înlocuiește cheile `sk_test_` / `whsec_` cu cele live
   (webhook-ul se creează din nou în modul live).

## Structură

```
backend-api/
  index.cjs           # fișierul de pornire pentru Hostinger
  server.js           # Express: API + site-ul compilat
  src/
    config.js db.js schema.sql auth.js mailer.js validation.js time.js
    routes/  auth.js  orders.js (formularul public)  admin.js (CRM)
frontend-client/
  public/             # imaginile site-ului, robots.txt, sitemap.xml
  src/
    pages/            # HomePage, OrderPage, ThankYouPage, Admin*
    styles/           # CSS-ul original al site-ului + stilul CRM-ului
```
