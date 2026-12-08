export const ORDER_STATUSES = [
    { value: 'new', label: 'Nouă' },
    { value: 'confirmed', label: 'Confirmată' },
    { value: 'paid', label: 'Achitată' },
    { value: 'shipped', label: 'Expediată' },
    { value: 'delivered', label: 'Livrată' },
    { value: 'cancelled', label: 'Anulată' }
];

export const statusLabel = (value) => ORDER_STATUSES.find((s) => s.value === value)?.label || value;

export const PAYMENT_STATUS_LABELS = {
    unpaid: 'Neîncasată',
    pending: 'Așteaptă plata',
    paid: 'Plătită',
    failed: 'Eșuată'
};

export const formatLabel = (format) => (format === 'online' ? 'Online (PDF)' : 'Fizică');

/** Sume: RON se afișează „lei”. */
export const formatMoney = (n, currency = 'RON') =>
    `${Number(n).toLocaleString('ro-RO').replace(/\./g, ' ')} ${currency === 'RON' ? 'lei' : String(currency).toLowerCase()}`;
