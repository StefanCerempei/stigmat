import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { usePage } from '../hooks/usePage';

// Aceleași mesaje ca în validarea din comanda.html vechi.
function messageFor(field) {
  const v = field.validity;
  if (v.valid) return null;
  if (v.valueMissing) return 'Acest câmp este obligatoriu';
  if (v.patternMismatch) {
    return field.id === 'telefon'
      ? 'Te rugăm să introduci un număr de telefon valid (9-15 cifre)'
      : 'Te rugăm să introduci doar litere';
  }
  if (v.typeMismatch) return 'Te rugăm să introduci o adresă de email validă';
  if (v.tooShort) return `Te rugăm să introduci minimum ${field.minLength} caractere`;
  if (v.rangeUnderflow || v.badInput) return 'Te rugăm să selectezi o cantitate validă';
  return 'Valoare invalidă';
}

/** RON se afișează „lei”, ca pe site; alte monede, cu codul lor. */
const currencyLabel = (c) => (c === 'RON' ? 'lei' : String(c || '').toLowerCase());

function Field({ id, label, error, children }) {
  return (
    <div className="form-single">
      <label htmlFor={id}>{label}</label>
      {children}
      <div className="error-message" style={{ display: error ? 'block' : 'none' }}>{error}</div>
    </div>
  );
}

export default function OrderPage() {
  usePage('page-comanda', 'Comandă cartea');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const formRef = useRef(null);
  // Prețurile și opțiunile vin de pe server (aceleași valori cu care se calculează totalul comenzii).
  const [price, setPrice] = useState({
    bookPrice: 50, ebookPrice: 50, shippingPrice: 0, currency: 'RON', cardPayments: false, ebookAvailable: false
  });
  useEffect(() => {
    api.pricing().then(setPrice).catch(() => {});
  }, []);
  const [format, setFormat] = useState('fizic');
  const online = format === 'online';
  const unit = currencyLabel(price.currency);
  const cancelled = params.get('anulat');
  const [errors, setErrors] = useState({});
  const [quantity, setQuantity] = useState('1');
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState('');

  const cantitate = online ? 1 : parseInt(quantity, 10) || 1;
  const pretBucata = online ? price.ebookPrice : price.bookPrice;
  const pretCarti = cantitate * pretBucata;
  const pretLivrare = online ? 0 : price.shippingPrice;

  const validate = (field) => {
    if (!field.required) return true;
    const msg = messageFor(field);
    setErrors((prev) => ({ ...prev, [field.id]: msg }));
    return !msg;
  };

  const onBlur = (e) => validate(e.target);
  const onInput = (e) => {
    if (errors[e.target.id]) validate(e.target);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const form = formRef.current;
    const fields = Array.from(form.querySelectorAll('input, select, textarea'));
    const results = fields.map(validate);
    if (results.includes(false)) {
      const first = fields.find((f) => f.required && messageFor(f));
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    setSending(true);
    try {
      const { code, checkoutUrl } = await api.createOrder(data);
      if (checkoutUrl) {
        // Plata cu cardul: pagina de plată securizată Stripe
        window.location.assign(checkoutUrl);
        return;
      }
      navigate('/multumim' + (code ? '?nr=' + encodeURIComponent(code) : ''));
    } catch (err) {
      setServerError(err.data?.fields ? 'Verifică datele marcate cu roșu.' : err.message);
      if (err.data?.fields) {
        // câmpurile API-ului au numele din formular; autograful are id-ul „semnatura”
        const { autograf, ...rest } = err.data.fields;
        setErrors((prev) => ({ ...prev, ...rest, ...(autograf ? { semnatura: autograf } : {}) }));
      }
    } finally {
      setSending(false);
    }
  };

  const common = { onBlur, onInput };
  const cls = (id) => (errors[id] ? 'invalid' : undefined);

  return (
    <div className="container">
      <div className="sidebar">
        <img src="/coperta3.png" alt="Carte" />
      </div>

      <div className="form-section">
        <h2>COMANDĂ VOLUMUL <i>STIGMAT</i></h2>
        <p>Completează datele necesare</p>

        <form id="orderForm" ref={formRef} onSubmit={onSubmit} noValidate>
          {cancelled && (
            <div className="error-message" style={{ display: 'block', textAlign: 'center', fontSize: '0.95rem', marginBottom: '1rem' }}>
              Plata comenzii {cancelled} a fost anulată. Poți încerca din nou.
            </div>
          )}

          <Field id="format" label="Varianta cărții*" error={errors.format}>
            <select
              id="format" name="format" required value={format} className={cls('format')} {...common}
              onChange={(e) => {
                setFormat(e.target.value);
                setErrors({});
              }}
            >
              <option value="fizic">Carte fizică (livrare la adresă)</option>
              <option value="online" disabled={!price.ebookAvailable}>
                Carte online (PDF, descărcare după plată){price.ebookAvailable ? '' : ' (curând)'}
              </option>
            </select>
          </Field>

          <div className="form-group">
            <Field id="prenume" label="Prenume*" error={errors.prenume}>
              <input type="text" id="prenume" name="prenume" required pattern="[A-Za-zĂÂÎȘȚăâîșț ]+" className={cls('prenume')} {...common} />
            </Field>
            <Field id="nume" label="Nume*" error={errors.nume}>
              <input type="text" id="nume" name="nume" required pattern="[A-Za-zĂÂÎȘȚăâîșț ]+" className={cls('nume')} {...common} />
            </Field>
          </div>

          <div className="form-group">
            <Field id="email" label="Email*" error={errors.email}>
              <input type="email" id="email" name="email" required className={cls('email')} {...common} />
            </Field>
            {!online && (
              <Field id="telefon" label="Telefon*" error={errors.telefon}>
                <input type="tel" id="telefon" name="telefon" required pattern="[0-9]{9,15}" className={cls('telefon')} {...common} />
              </Field>
            )}
          </div>

          {!online && (
            <Field id="adresa" label="Adresă de livrare*" error={errors.adresa}>
              <textarea id="adresa" name="adresa" rows="3" required minLength={10} className={cls('adresa')} {...common}></textarea>
            </Field>
          )}

          <div className="form-group">
            {!online && (
              <Field id="cantitate" label="Cantitate*" error={errors.cantitate}>
                <input
                  type="number" id="cantitate" name="cantitate" min="1" required value={quantity}
                  onChange={(e) => setQuantity(e.target.value)} className={cls('cantitate')} {...common}
                />
              </Field>
            )}
            <Field id="plata" label="Metodă de plată*" error={errors.plata}>
              <select
                key={format} id="plata" name="plata" required defaultValue={online && price.cardPayments ? 'Card online' : ''}
                className={cls('plata')} {...common} onChange={onInput}
              >
                <option value="">Selectează...</option>
                <option value="Card online" disabled={!price.cardPayments}>
                  Card online{price.cardPayments ? '' : ' (curând)'}
                </option>
                {!online && <option value="Plata la livrare">Plată la livrare</option>}
                {!online && <option value="Transfer bancar">Transfer bancar</option>}
              </select>
            </Field>
          </div>

          {!online && (
            <Field id="semnatura" label="Autograf*" error={errors.semnatura}>
              <select id="semnatura" name="autograf" required defaultValue="" className={cls('semnatura')} {...common} onChange={onInput}>
                <option value="">Selectează...</option>
                <option value="Da">Da</option>
                <option value="Nu">Nu</option>
              </select>
            </Field>
          )}

          {/* Câmp anti-spam: rămâne gol pentru oameni */}
          <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <label htmlFor="website">Nu completa acest câmp</label>
            <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>

          <div className="price-summary">
            <div className="price-row">
              <span>{online ? 'Carte online' : 'Preț carte'} ({pretBucata} {unit}{online ? '' : '/buc'}):</span>
              <span id="pret-carti">{pretCarti} {unit}</span>
            </div>
            <div className="price-row">
              <span>Livrare:</span>
              <span id="pret-livrare">{online ? '—' : pretLivrare === 0 ? 'GRATUITĂ' : `${pretLivrare} ${unit}`}</span>
            </div>
            <div className="price-row price-total">
              <span>Total de plată:</span>
              <span id="pret-total">{pretCarti + pretLivrare} {unit}</span>
            </div>
          </div>

          {serverError && (
            <div className="error-message" style={{ display: 'block', textAlign: 'center', fontSize: '0.95rem', marginTop: '1rem' }}>
              {serverError}
            </div>
          )}

          <div className="form-footer">
            <button type="button" className="btn-back" onClick={() => navigate('/')}>
              <Link to="/" style={{ textDecoration: 'none', color: 'black' }}>Înapoi</Link>
            </button>
            <button type="submit" className="btn-next" id="submitBtn" disabled={sending}>
              {sending ? 'Se trimite...' : 'Plasează comanda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
