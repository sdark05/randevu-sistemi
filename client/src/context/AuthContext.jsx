import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api.js';

// Oturum yönetimi: giriş, kayıt, çıkış ve mevcut kullanıcı bilgisi.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(() => {
    tokenStore.set(null);
    setUser(null);
  }, []);

  // Sayfa yenilendiğinde token varsa kullanıcıyı yükle.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => tokenStore.set(null))
      .finally(() => setLoading(false));
  }, []);

  // Herhangi bir istekte 401 gelirse oturumu kapat.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.set(null);
      setUser(null);
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const handleAuth = useCallback(({ data }) => {
    tokenStore.set(data.token);
    setUser(data.user);
    setSessionExpired(false);
    return data.user;
  }, []);

  const login = useCallback(
    (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }).then(handleAuth),
    [handleAuth]
  );

  const register = useCallback(
    (fields) => api('/auth/register', { method: 'POST', body: fields }).then(handleAuth),
    [handleAuth]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: user?.role === 'admin',
      sessionExpired,
      clearSessionExpired: () => setSessionExpired(false),
      login,
      register,
      logout,
    }),
    [user, loading, sessionExpired, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return ctx;
}
