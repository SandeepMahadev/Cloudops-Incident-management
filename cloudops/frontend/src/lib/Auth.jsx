import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

const Context = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(
    !!sessionStorage.getItem("cloudops-token"),
  );
  function logout() {
    sessionStorage.removeItem("cloudops-token");
    setUser(null);
  }
  useEffect(() => {
    const expire = () => logout();
    window.addEventListener("cloudops-session-expired", expire);
    if (sessionStorage.getItem("cloudops-token"))
      api("/auth/me")
        .then(setUser)
        .catch(logout)
        .finally(() => setLoading(false));
    return () => window.removeEventListener("cloudops-session-expired", expire);
  }, []);
  async function signIn(values, register) {
    const result = await api(register ? "/auth/register" : "/auth/login", {
      method: "POST",
      body: values,
    });
    sessionStorage.setItem("cloudops-token", result.token);
    setUser(result.user);
  }
  return (
    <Context.Provider value={{ user, loading, signIn, logout }}>
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
