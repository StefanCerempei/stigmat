import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePage } from '../hooks/usePage';

export default function AdminLogin() {
    usePage('page-admin', 'Autentificare · STIGMAT CRM');
    const { user, authChecked, loginUser } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    if (authChecked && user) return <Navigate to="/admin" replace />;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            await loginUser(form.email, form.password);
            navigate(location.state?.from || '/admin', { replace: true });
        } catch (err) {
            setError(err.message);
            setForm((f) => ({ ...f, password: '' }));
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="page narrow">
            <div className="panel auth-card">
                <h1 className="brand-big">STIGMAT</h1>
                <h2>Intră în CRM</h2>
                {error && <div className="error">{error}</div>}
                <form onSubmit={submit}>
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="username" autoFocus />
                    <label htmlFor="password">Parolă</label>
                    <input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="current-password" />
                    <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                        {busy ? 'Se verifică...' : 'Intră'}
                    </button>
                </form>
            </div>
        </main>
    );
}
