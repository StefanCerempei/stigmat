import React, { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { exportCsvUrl } from '../api/client';
import { usePage } from '../hooks/usePage';

export default function AdminLayout() {
    usePage('page-admin', 'Comenzi · STIGMAT CRM');
    const { user, logoutUser, flash, setFlash } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Mesajul de confirmare dispare după câteva secunde.
    useEffect(() => {
        if (!flash) return undefined;
        const t = setTimeout(() => setFlash(''), 6000);
        return () => clearTimeout(t);
    }, [flash, setFlash]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    const logout = async () => {
        await logoutUser();
        navigate('/admin/login', { replace: true });
    };

    return (
        <>
            <header className="topbar">
                <NavLink to="/admin" className="brand">
                    STIGMAT <span>comenzi</span>
                </NavLink>
                <nav>
                    <NavLink to="/admin" end>Comenzi</NavLink>
                    <a href={exportCsvUrl}>Export CSV</a>
                    <NavLink to="/admin/parola">Parola</NavLink>
                    <a href="/" target="_blank" rel="noopener noreferrer">Site</a>
                    <button type="button" className="link" onClick={logout} title={user?.email}>Ieșire</button>
                </nav>
            </header>
            <main className="page">
                {flash && <div className="flash">{flash}</div>}
                <Outlet />
            </main>
        </>
    );
}

export function StatusBadge({ status, children }) {
    return <span className={`badge badge-${status}`}>{children}</span>;
}
