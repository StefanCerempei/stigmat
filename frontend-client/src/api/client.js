// Toate apelurile către backend trec pe aici.

// Implicit API-ul e pe același domeniu (/api). VITE_API_URL e necesar doar dacă e pe alt domeniu.
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
    constructor(message, status, data) {
        super(message);
        this.status = status;
        this.data = data;
    }
}

async function request(path, { method = 'GET', body } = {}) {
    let res;
    try {
        res = await fetch(`${API_BASE}/api${path}`, {
            method,
            credentials: 'include', // trimite cookie-ul de sesiune
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            body: body ? JSON.stringify(body) : undefined
        });
    } catch {
        throw new ApiError('Nu ne-am putut conecta la server. Verifică internetul și încearcă din nou.', 0);
    }

    // Dacă serverul API nu rulează, hostingul poate întoarce pagina HTML a site-ului în loc de JSON.
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    if (!isJson) {
        throw new ApiError('Serviciul de comenzi nu răspunde momentan. Te rugăm să încerci din nou puțin mai târziu.', res.status);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new ApiError(data.error || `Cererea a eșuat (${res.status})`, res.status, data);
    }
    return data;
}

export const api = {
    pricing: () => request('/pricing'),
    createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
    orderPayment: (code, sessionId) =>
        request(`/orders/${encodeURIComponent(code)}/payment?session_id=${encodeURIComponent(sessionId)}`),

    me: () => request('/auth/me'),
    login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
    logout: () => request('/auth/logout', { method: 'POST', body: {} }),
    changePassword: (payload) => request('/auth/password', { method: 'POST', body: payload }),

    adminOrders: ({ status = '', q = '', page = 1 } = {}) =>
        request(`/admin/orders?${new URLSearchParams({ status, q, page: String(page) })}`),
    adminOrder: (id) => request(`/admin/orders/${encodeURIComponent(id)}`),
    adminUpdateOrder: (id, changes) => request(`/admin/orders/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes })
};

export const exportCsvUrl = `${API_BASE}/api/admin/orders/export.csv`;
