import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('freshmart_token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('freshmart_user')); }
    catch { return null; }
  });

  const login = (newToken, newUser) => {
    localStorage.setItem('freshmart_token', newToken);
    localStorage.setItem('freshmart_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };
  const logout = () => {
    localStorage.removeItem('freshmart_token');
    localStorage.removeItem('freshmart_user');
    setToken(null);
    setUser(null);
  };
  useEffect(() => {
    window.addEventListener('freshmart:unauthorized', logout);
    return () => window.removeEventListener('freshmart:unauthorized', logout);
  }, []);
  return <AuthContext.Provider value={{ token, user, login, logout, setUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
