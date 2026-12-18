import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vynzo-user') || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('vynzo-token')));

  useEffect(() => {
    const token = localStorage.getItem('vynzo-token');
    if (!token) return;
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('vynzo-token');
        localStorage.removeItem('vynzo-user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('vynzo-token', data.token);
    localStorage.setItem('vynzo-user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const loginAdmin = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/admin/login', credentials);
    localStorage.setItem('vynzo-token', data.token);
    localStorage.setItem('vynzo-user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('vynzo-token', data.token);
    localStorage.setItem('vynzo-user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('vynzo-token');
    localStorage.removeItem('vynzo-user');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, loginAdmin, register, logout }), [user, loading, login, loginAdmin, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

