import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

// Starea contului de administrator. Sesiunea e un cookie httpOnly pe server;
// aici ținem doar datele publice ale utilizatorului.
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    const [flash, setFlash] = useState('');

    const refresh = useCallback(async () => {
        try {
            const { user } = await api.me();
            setUser(user);
            return user;
        } catch {
            setUser(null);
            return null;
        } finally {
            setAuthChecked(true);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const loginUser = async (email, password) => {
        const { user } = await api.login(email, password);
        setUser(user);
        return user;
    };

    const logoutUser = async () => {
        await api.logout().catch(() => {});
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, authChecked, loginUser, logoutUser, refresh, flash, setFlash }}>
            {children}
        </AuthContext.Provider>
    );
};
