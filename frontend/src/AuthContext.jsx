import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api("/auth/me")
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const handleToken = useCallback((res) => {
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const login = (username, password) =>
    api("/auth/login", { method: "POST", body: { username, password } }).then(handleToken);
  const register = (data) => api("/auth/register", { method: "POST", body: data }).then(handleToken);
  const continueAsGuest = () => api("/auth/guest", { method: "POST" }).then(handleToken);
  const upgrade = (data) => api("/auth/upgrade", { method: "POST", body: data }).then(handleToken);
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, continueAsGuest, upgrade, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
