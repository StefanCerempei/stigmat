import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import OrderPage from './pages/OrderPage';
import FlipbookPage from './pages/FlipbookPage';
import ThankYouPage from './pages/ThankYouPage';
import AdminLogin from './pages/AdminLogin';
import AdminLayout from './pages/AdminLayout';
import AdminOrders from './pages/AdminOrders';
import AdminOrderDetail from './pages/AdminOrderDetail';
import AdminPassword from './pages/AdminPassword';
import NotFoundPage from './pages/NotFoundPage';
import './styles/home.css';
import './styles/comanda.css';
import './styles/thanks.css';
import './styles/admin.css';

/** Paginile CRM-ului: doar cu login. */
function RequireAdmin({ children }) {
    const { user, authChecked } = useAuth();
    const location = useLocation();
    if (!authChecked) return <p style={{ padding: '2rem', color: '#8a6f78' }}>Se încarcă...</p>;
    if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
    return children;
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/rasfoieste" element={<FlipbookPage />} />
                    <Route path="/comanda" element={<OrderPage />} />
                    <Route path="/multumim" element={<ThankYouPage />} />

                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route
                        path="/admin"
                        element={
                            <RequireAdmin>
                                <AdminLayout />
                            </RequireAdmin>
                        }
                    >
                        <Route index element={<AdminOrders />} />
                        <Route path="comenzi/:id" element={<AdminOrderDetail />} />
                        <Route path="parola" element={<AdminPassword />} />
                    </Route>

                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
