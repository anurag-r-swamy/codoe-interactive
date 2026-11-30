import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('codesync_token'));
  const [loading, setLoading] = useState(true);

  // Verify token on application startup
  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem('codesync_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (res.data.success && res.data.user) {
          setUser(res.data.user);
        } else {
          localStorage.removeItem('codesync_token');
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.warn('[Auth] Session expired or invalid:', err.message);
        localStorage.removeItem('codesync_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const login = useCallback(async (loginIdentifier, password) => {
    const res = await api.post('/auth/login', { login: loginIdentifier, password });
    if (res.data.success) {
      const receivedToken = res.data.token;
      const receivedUser = res.data.user;

      localStorage.setItem('codesync_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return receivedUser;
    }
    throw new Error(res.data.message || 'Login failed');
  }, []);

  const register = useCallback(async (formData) => {
    const res = await api.post('/auth/register', formData);
    if (res.data.success) {
      const receivedToken = res.data.token;
      const receivedUser = res.data.user;

      localStorage.setItem('codesync_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return receivedUser;
    }
    throw new Error(res.data.message || 'Registration failed');
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('codesync_token');
      setToken(null);
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((updatedUserData) => {
    setUser((prev) => ({ ...prev, ...updatedUserData }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

