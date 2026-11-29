import { describe, it, expect, beforeEach } from "vitest";
import api, {
  clearAccessToken,
  getAccessToken,
  isDemoModeEnabled,
  normalizeNamesInResponse,
  setAccessToken,
} from "./api";
import { logout } from "./auth";

describe("API client, Demo Mode gating, and Auth helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAccessToken();
  });

  it("disables demo mode by default when flag is absent", () => {
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("enables demo mode when careflow_demo_mode is explicitly set", () => {
    localStorage.setItem("careflow_demo_mode", "true");
    expect(isDemoModeEnabled()).toBe(true);
  });

  it("clears in-memory access token, user state, and demo mode flag on logout", () => {
    setAccessToken("jwt-123");
    localStorage.setItem("careflow_user", JSON.stringify({ id: "1" }));
    localStorage.setItem("careflow_demo_mode", "true");

    logout();

    expect(getAccessToken()).toBeNull();
    expect(localStorage.getItem("careflow_token")).toBeNull();
    expect(localStorage.getItem("careflow_refresh_token")).toBeNull();
    expect(localStorage.getItem("careflow_user")).toBeNull();
    expect(localStorage.getItem("careflow_demo_mode")).toBeNull();
  });

  it("injects Authorization Bearer header when in-memory access token is set", async () => {
    setAccessToken("test-jwt-token");
    const handlers = api.interceptors.request.handlers;
    const config = await handlers[0].fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBe("Bearer test-jwt-token");
    expect(localStorage.getItem("careflow_token")).toBeNull();
  });

  it("propagates real 500 error when demo mode is off", async () => {
    const errorHandler = api.interceptors.response.handlers[0].rejected;
    const err = {
      response: { status: 500, data: { detail: "Internal error" } },
      config: { url: "/patients", method: "get" },
    };
    await expect(errorHandler(err)).rejects.toEqual(err);
  });

  it("returns mock fallback on network error only when demo mode is explicitly enabled", async () => {
    localStorage.setItem("careflow_demo_mode", "true");
    const errorHandler = api.interceptors.response.handlers[0].rejected;
    const res = await errorHandler({
      message: "Network Error",
      config: { url: "/patients", method: "get" },
    });
    expect(res.status).toBe(200);
    expect(res.statusText).toBe("OK (Demo Mode Fallback)");
    expect(Array.isArray(res.data.content)).toBe(true);
  });

  it("normalizes legacy seeded clinician/patient names recursively", () => {
    const payload = {
      doctor: "Dr. Sarah Jenkins",
      nested: [{ patient: "Eleanor Vance" }],
    };
    normalizeNamesInResponse(payload);
    expect(payload.doctor).toBe("Dr. Aarav Sharma");
    expect(payload.nested[0].patient).toBe("Ramesh Kumar");
  });
});
