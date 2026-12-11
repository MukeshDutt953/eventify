import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  // On every page load, ask the server "who am I?" using the login cookie
  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((data) => active && setOrg(data.organization))
      .catch(() => active && setOrg(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.login(email, password);
    setOrg(data.organization);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setOrg(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ org, setOrg, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);