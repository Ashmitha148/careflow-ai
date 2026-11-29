/**
 * Authentication service helpers for login, registration, token refresh, and logout.
 *
 * Short-lived access tokens are stored in `careflow_token`; refresh tokens are managed
 * server-side via an `HttpOnly` cookie (`careflow_refresh_token`) sent automatically
 * with `withCredentials: true`.
 */
import api, { isDemoModeEnabled } from "./api";
import { MOCK_USERS } from "./mockDemoData";

const TOKEN_KEY = "careflow_token";

function storeAccessToken(data) {
  if (data?.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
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
        const demoData = {
          token: "demo-jwt-token-" + (mockUser.role || "DOCTOR").toLowerCase(),
          user: { ...mockUser },
        };
        storeAccessToken(demoData);
        localStorage.setItem("careflow_user", JSON.stringify(demoData.user));
        localStorage.setItem("careflow_demo_mode", "true");
        return demoData.user;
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
  // Revoke/clear the HttpOnly refresh cookie on the server (best-effort)
  api.post("/auth/logout").catch(() => {});
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("careflow_refresh_token");
  localStorage.removeItem("careflow_user");
  localStorage.removeItem("careflow_demo_mode");
}
