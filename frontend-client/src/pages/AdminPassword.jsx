import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminPassword() {
    const { setFlash } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            await api.changePassword(form);
            setFlash('Parola a fost schimbată.');
            navigate('/admin');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="panel form-card">
            <h2>Schimbă parola</h2>
            {error && <div className="error">{error}</div>}
            <form onSubmit={submit}>
                <label htmlFor="current">Parola actuală</label>
                <input id="current" type="password" value={form.currentPassword} onChange={set('currentPassword')} required autoComplete="current-password" />
                <label htmlFor="new">Parola nouă (minim 10 caractere)</label>
                <input id="new" type="password" value={form.newPassword} onChange={set('newPassword')} required minLength={10} autoComplete="new-password" />
                <label htmlFor="confirm">Repetă parola nouă</label>
                <input id="confirm" type="password" value={form.confirmPassword} onChange={set('confirmPassword')} required minLength={10} autoComplete="new-password" />
                <button type="submit" className="btn btn-primary" disabled={busy}>Salvează</button>
            </form>
        </div>
    );
}
