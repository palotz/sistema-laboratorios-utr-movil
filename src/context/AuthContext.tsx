import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  deleteStorageItem,
  getStorageItem,
  setStorageItem,
} from '../utils/storage';
import { AuthUser, LoginPayload, RegisterPayload } from '../types';
import { loginRequest, registerRequest } from '../services/authService';
import { setUnauthorizedHandler, TOKEN_KEY, USER_KEY } from '../services/api';
import { decodeJwtPayload, isJwtExpired } from '../utils/jwt';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = async () => {
    await Promise.all([
      deleteStorageItem(TOKEN_KEY),
      deleteStorageItem(USER_KEY),
    ]);
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedToken = await getStorageItem(TOKEN_KEY);
        const storedUser = await getStorageItem(USER_KEY);

        if (!storedToken || isJwtExpired(storedToken)) {
          await clearSession();
          return;
        }

        setToken(storedToken);
        if (storedUser) {
          setUser(JSON.parse(storedUser) as AuthUser);
        } else {
          const payload = decodeJwtPayload(storedToken);
          if (payload?.id && payload?.rol) {
            setUser({
              id: payload.id,
              nombre: 'Estudiante',
              matricula: payload.matricula,
              rol: payload.rol,
            });
          }
        }
      } catch {
        await clearSession();
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, []);

  const login = async (payload: LoginPayload) => {
    const data = await loginRequest(payload);
    if (!data?.token || !data?.user) {
      throw new Error('Respuesta inválida del servidor al iniciar sesión.');
    }

    const jwtPayload = decodeJwtPayload(data.token);
    const sessionUser: AuthUser = {
      ...data.user,
      matricula: data.user.matricula ?? jwtPayload?.matricula,
      email: data.user.email ?? payload.email,
      rol: data.user.rol ?? jwtPayload?.rol ?? 'USER',
    };

    await setStorageItem(TOKEN_KEY, data.token);
    await setStorageItem(USER_KEY, JSON.stringify(sessionUser));
    setToken(data.token);
    setUser(sessionUser);
  };

  const register = async (payload: RegisterPayload) => {
    await registerRequest(payload);
  };

  const logout = async () => {
    await clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return context;
}
