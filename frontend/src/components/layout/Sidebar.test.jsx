import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Sidebar from "./Sidebar";
import * as AuthContextModule from "../../context/AuthContext";
import { useStore } from "../../store/useStore";

describe("Sidebar role-based navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useStore.setState({ isCopilotOpen: false, activeTab: "overview", isMobileNavOpen: false });
  });

  it("renders clinical links for DOCTOR and hides admin Audit trail", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", fullName: "Dr. Aarav Sharma", role: "DOCTOR" },
      logout: vi.fn(),
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={["/overview"]}>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByText("Patients")).toBeInTheDocument();
    expect(screen.getByText("Medications")).toBeInTheDocument();
    expect(screen.queryByText("Audit trail")).not.toBeInTheDocument();
  });

  it("renders Audit trail link for ADMIN", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "7", fullName: "Aditi Rao", role: "ADMIN" },
      logout: vi.fn(),
      isAdmin: true,
    });

    render(
      <MemoryRouter initialEntries={["/audit"]}>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText("Audit trail")).toBeInTheDocument();
  });

  it("renders patient-specific navigation for PATIENT role", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "6", fullName: "Ramesh Kumar", role: "PATIENT" },
      logout: vi.fn(),
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={["/my-care"]}>
        <Sidebar />
      </MemoryRouter>
    );

    expect(screen.getByText("My Care")).toBeInTheDocument();
    expect(screen.getByText("Verify Medication")).toBeInTheDocument();
    expect(screen.queryByText("Shift handoffs")).not.toBeInTheDocument();
  });

  it("toggles CareFlow Copilot drawer from sidebar button", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", fullName: "Dr. Aarav Sharma", role: "DOCTOR" },
      logout: vi.fn(),
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={["/overview"]}>
        <Sidebar />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("CareFlow Copilot"));
    expect(useStore.getState().isCopilotOpen).toBe(true);
  });
});
