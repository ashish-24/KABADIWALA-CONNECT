import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  getAccountSnapshot,
  getToken,
  removeAccountSnapshot,
  saveAccountSnapshot,
  setActiveUserEmail,
  setToken,
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch('/auth/me')
      .then((data) => {
        setUser(data.user);
        setActiveUserEmail(data.user?.email);
        if (data.accountSnapshot && data.user?.email) {
          saveAccountSnapshot(data.user.email, data.accountSnapshot);
        }
      })
      .catch(() => {
        setToken(null);
        setActiveUserEmail(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        accountSnapshot: getAccountSnapshot(email),
      }),
    });
    if (data.otpRequired) {
      return data;
    }
    setToken(data.token);
    setActiveUserEmail(data.user?.email);
    setUser(data.user);
    return { user: data.user };
  };

  const verifyLoginOtp = async ({ email, code, otpToken, loginChallengeToken }) => {
    const data = await apiFetch('/auth/login-verify', {
      method: 'POST',
      body: JSON.stringify({
        email,
        code,
        otpToken,
        loginChallengeToken,
        accountSnapshot: getAccountSnapshot(email),
      }),
    });
    setToken(data.token);
    setActiveUserEmail(data.user?.email);
    if (data.accountSnapshot && data.user?.email) {
      saveAccountSnapshot(data.user.email, data.accountSnapshot);
    }
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(data.token);
    setActiveUserEmail(data.user?.email);
    if (data.accountSnapshot && data.user?.email) {
      saveAccountSnapshot(data.user.email, data.accountSnapshot);
    }
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setActiveUserEmail(null);
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const data = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (data.accountSnapshot && data.user?.email) {
      saveAccountSnapshot(data.user.email, data.accountSnapshot);
    }
    setUser(data.user);
    return data.user;
  };

  const deleteAccount = async () => {
    const currentEmail = user?.email;
    await apiFetch('/auth/account', { method: 'DELETE' });
    removeAccountSnapshot(currentEmail);
    setToken(null);
    setActiveUserEmail(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyLoginOtp, register, logout, updateProfile, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
