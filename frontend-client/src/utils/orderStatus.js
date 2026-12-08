export const ORDER_STATUSES = [
    { value: 'new', label: 'Nouă' },
    { value: 'confirmed', label: 'Confirmată' },
    { value: 'paid', label: 'Achitată' },
    { value: 'shipped', label: 'Expediată' },
    { value: 'delivered', label: 'Livrată' },
    { value: 'cancelled', label: 'Anulată' }
];

export const statusLabel = (value) => ORDER_STATUSES.find((s) => s.value === value)?.label || value;

export const formatMdl = (n) => `${Number(n).toLocaleString('ro-RO').replace(/\./g, ' ')} mdl`;
