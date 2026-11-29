/**
 * Authentication service helpers for login, registration, token refresh, and logout.
 *
 * Short-lived access tokens are held in memory via `setAccessToken` (never in
 * `localStorage`); refresh tokens are managed exclusively via an `HttpOnly` cookie
 * (`careflow_refresh_token`) sent automatically with `withCredentials: true`.
 */
import api, { clearAccessToken, isDemoModeEnabled, setAccessToken } from "./api";
import { MOCK_USERS } from "./mockDemoData";

function storeAccessToken(data) {
  if (data?.token) {
    setAccessToken(data.token);
  }
}

export async function login(email, password) {
  try {
    const response = await api.post("/auth/login", { email, password });
    storeAccessToken(response.data);
    if (response.data.user) {
      localStorage.setItem("careflow_user", JSON.stringify(response.data.user));
    }
    return response.data.user;
  } catch (err) {
    if (isDemoModeEnabled()) {
      const mockUser = MOCK_USERS[email];
      if (mockUser) {
        const demoToken = "demo-jwt-token-" + (mockUser.role || "DOCTOR").toLowerCase();
        setAccessToken(demoToken);
        localStorage.setItem("careflow_user", JSON.stringify({ ...mockUser }));
        localStorage.setItem("careflow_demo_mode", "true");
        return { ...mockUser };
      }
    }
    throw err;
  }
}

export async function register(email, password, fullName, role) {
  const response = await api.post("/auth/register", {
    email,
    password,
    fullName,
    role,
  });
  storeAccessToken(response.data);
  if (response.data.user) {
    localStorage.setItem("careflow_user", JSON.stringify(response.data.user));
  }
  return response.data.user;
}

export async function refreshAccessToken() {
  // Browser sends the HttpOnly careflow_refresh_token cookie automatically
  const response = await api.post("/auth/refresh", {});
  storeAccessToken(response.data);
  return response.data.user;
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me");
  return response.data;
}

export function logout() {
  // Revoke the refresh-token family on the server and clear the HttpOnly cookie
  api.post("/auth/logout").catch(() => {});
  clearAccessToken();
  localStorage.removeItem("careflow_user");
  localStorage.removeItem("careflow_demo_mode");
}
