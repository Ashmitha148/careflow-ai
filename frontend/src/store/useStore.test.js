import { describe, it, expect, beforeEach } from "vitest";
import { useStore } from "./useStore";

describe("useStore Zustand state", () => {
  beforeEach(() => {
    localStorage.clear();
    useStore.setState({
      activeTab: "timeline",
      selectedPatientId: "a1111111-1111-1111-1111-111111111111",
      isCopilotOpen: false,
      isMobileNavOpen: false,
      theme: "dark",
      unreadNotifications: 0,
      latestNotification: null,
      realtimeStatus: "disconnected",
    });
  });

  it("toggles copilot and mobile nav state", () => {
    useStore.getState().toggleCopilot();
    expect(useStore.getState().isCopilotOpen).toBe(true);
    useStore.getState().toggleMobileNav();
    expect(useStore.getState().isMobileNavOpen).toBe(true);
    useStore.getState().setMobileNavOpen(false);
    expect(useStore.getState().isMobileNavOpen).toBe(false);
  });

  it("toggles theme and updates document root classes", () => {
    useStore.getState().toggleTheme();
    expect(useStore.getState().theme).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(localStorage.getItem("careflow_theme")).toBe("light");

    useStore.getState().toggleTheme();
    expect(useStore.getState().theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("updates notifications and realtime status", () => {
    useStore.getState().setUnreadNotifications(5);
    useStore.getState().setLatestNotification({ type: "CRITICAL_ALERT", message: "SpO2 low" });
    useStore.getState().setRealtimeStatus("connected");

    expect(useStore.getState().unreadNotifications).toBe(5);
    expect(useStore.getState().latestNotification.message).toBe("SpO2 low");
    expect(useStore.getState().realtimeStatus).toBe("connected");

    useStore.getState().clearLatestNotification();
    expect(useStore.getState().latestNotification).toBeNull();
  });
});
