import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Topbar from "./Topbar";
import * as AuthContextModule from "../../context/AuthContext";
import { useStore } from "../../store/useStore";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../../services/notificationsHooks", () => ({
  useUnreadCount: vi.fn(),
}));

describe("Topbar component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useStore.setState({
      isCopilotOpen: false,
      theme: "dark",
      unreadNotifications: 3,
      latestNotification: null,
    });
  });

  it("displays clinician details, unread badge, and toggles Copilot", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", email: "doctor1@careflow.ai", fullName: "Dr. Aarav Sharma", role: "DOCTOR" },
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Topbar />
      </MemoryRouter>
    );

    expect(screen.getByText("Dr. Aarav Sharma")).toBeInTheDocument();
    expect(screen.getByText("DOCTOR")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("Open CareFlow AI Copilot"));
    expect(useStore.getState().isCopilotOpen).toBe(true);
  });

  it("opens profile dropdown with Timeline/Medications links and handles logout", async () => {
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", email: "doctor1@careflow.ai", fullName: "Dr. Aarav Sharma", role: "DOCTOR" },
      logout: logoutMock,
    });

    render(
      <MemoryRouter>
        <Topbar />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTitle("Clinician profile & actions"));
    expect(screen.getByText("Clinical Timeline")).toBeInTheDocument();
    expect(screen.getByText("Medications & MAR")).toBeInTheDocument();
    expect(screen.getByText("Shift Handoffs")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Clinical Timeline"));
    expect(mockNavigate).toHaveBeenCalledWith("/timeline");

    fireEvent.click(screen.getByTitle("Clinician profile & actions"));
    fireEvent.click(screen.getByText("Log out of session"));

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });
  });

  it("shows Demo Mode badge only when demo mode is active", () => {
    localStorage.setItem("careflow_demo_mode", "true");
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", email: "doctor1@careflow.ai", role: "DOCTOR" },
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Topbar />
      </MemoryRouter>
    );

    expect(screen.getByText("Demo Mode")).toBeInTheDocument();
  });
});
