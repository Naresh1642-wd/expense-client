import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, loadSavedApiUrl, setUnauthorizedHandler } from '../api/client';
import { STORAGE_KEYS } from '../constants';

const AuthContext = createContext(null);

async function clearCachedScreens() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const stale = keys.filter((k) => k.startsWith(STORAGE_KEYS.CACHE_PREFIX));
    if (stale.length) await AsyncStorage.multiRemove(stale);
  } catch {}
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await AsyncStorage.multiRemove([STORAGE_KEYS.AUTH_TOKEN, STORAGE_KEYS.AUTH_USER]).catch(
      () => {}
    );
    await clearCachedScreens();
  }, []);

  const updateUser = useCallback((next) => {
    setUser(next);
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    (async () => {
      try {
        await loadSavedApiUrl();
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.AUTH_USER),
        ]);
        if (!savedToken) return;

        if (savedUser) {
          // Open the app immediately with the remembered account; verify the session in the background.
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
          setLoading(false);
          api
            .getMe(savedToken)
            .then(({ user: me }) => updateUser(me))
            .catch(() => {}); // a rejected token triggers logout via the 401 handler; offline is fine
          return;
        }

        const { user: me } = await api.getMe(savedToken);
        setToken(savedToken);
        updateUser(me);
      } catch (err) {
        if (/token|authorization|expired|not found/i.test(err.message || '')) {
          await AsyncStorage.multiRemove([
            STORAGE_KEYS.AUTH_TOKEN,
            STORAGE_KEYS.AUTH_USER,
          ]).catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [updateUser]);

  async function startSession(data) {
    await AsyncStorage.multiSet([
      [STORAGE_KEYS.AUTH_TOKEN, data.token],
      [STORAGE_KEYS.AUTH_USER, JSON.stringify(data.user)],
    ]);
    setToken(data.token);
    setUser(data.user);
  }

  async function login(email, password) {
    await startSession(await api.login({ email, password }));
  }

  async function register(payload) {
    await startSession(await api.register(payload));
  }

  return (
    <AuthContext.Provider value={{ token, user, setUser: updateUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
