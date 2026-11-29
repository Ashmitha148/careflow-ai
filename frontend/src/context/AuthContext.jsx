import { createContext, useContext, useEffect, useState } from "react";
import {
  login as loginRequest,
  register as registerRequest,
  logout as logoutRequest,
  refreshAccessToken,
  getCurrentUser,
} from "../services/auth";
import { clearAccessToken, isDemoModeEnabled, normalizeNamesInResponse, setAccessToken } from "../services/api";

function cleanUser(user) {
  if (!user) return null;
  const clone = { ...user };
  normalizeNamesInResponse(clone);
  return clone;
}

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("careflow_user");
      return saved ? cleanUser(JSON.parse(saved)) : null;
    } catch (_) {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // On page reload, restore the in-memory access token via the HttpOnly refresh cookie
    refreshAccessToken()
      .then(() => getCurrentUser())
      .then((me) => {
        const cleaned = cleanUser(me);
        setUser(cleaned);
        try {
          localStorage.setItem("careflow_user", JSON.stringify(cleaned));
        } catch (_) {}
      })
      .catch(() => {
        const saved = localStorage.getItem("careflow_user");
        if (isDemoModeEnabled() && saved) {
          try {
            const parsed = cleanUser(JSON.parse(saved));
            setAccessToken("demo-jwt-token-" + (parsed?.role || "DOCTOR").toLowerCase());
            setUser(parsed);
            return;
          } catch (_) {}
        }
        clearAccessToken();
        localStorage.removeItem("careflow_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const loggedInUser = await loginRequest(email, password);
    const cleaned = cleanUser(loggedInUser);
    setUser(cleaned);
    try {
      localStorage.setItem("careflow_user", JSON.stringify(cleaned));
    } catch (_) {}
    return cleaned;
  }

  async function register(email, password, fullName, role) {
    const registeredUser = await registerRequest(
      email,
      password,
      fullName,
      role,
    );
    const cleaned = cleanUser(registeredUser);
    setUser(cleaned);
    try {
      localStorage.setItem("careflow_user", JSON.stringify(cleaned));
    } catch (_) {}
    return cleaned;
  }

  function logout() {
    logoutRequest();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isDoctor: user?.role === "DOCTOR",
        isNurse: user?.role === "NURSE",
        isCaregiver: user?.role === "CAREGIVER" || user?.role === "READ_ONLY",
        isPatient: user?.role === "PATIENT",
        isAdmin: user?.role === "ADMIN",
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
