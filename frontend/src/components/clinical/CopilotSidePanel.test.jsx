import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CopilotSidePanel from "./CopilotSidePanel";
import * as AuthContextModule from "../../context/AuthContext";
import * as copilotApi from "../../services/copilotApi";
import { useStore } from "../../store/useStore";

describe("CopilotSidePanel component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", role: "DOCTOR" },
    });
  });

  it("renders nothing when isCopilotOpen is false", () => {
    useStore.setState({ isCopilotOpen: false });
    const { container } = render(<CopilotSidePanel />);
    expect(container.firstChild).toBeNull();
  });

  it("renders patient selector, tabs, and submits quick Q&A query", async () => {
    useStore.setState({
      isCopilotOpen: true,
      selectedPatientId: "a1111111-1111-1111-1111-111111111111",
    });
    vi.spyOn(copilotApi, "askTimelineQuestion").mockResolvedValue("HR 78 bpm, SpO2 98%");

    render(<CopilotSidePanel />);

    expect(screen.getByText("CareFlow Copilot")).toBeInTheDocument();
    fireEvent.click(screen.getByText(/What are the latest vitals/i));

    await waitFor(() => {
      expect(screen.getByText("HR 78 bpm, SpO2 98%")).toBeInTheDocument();
    });
  });

  it("shows explicit error message when Copilot API fails", async () => {
    useStore.setState({
      isCopilotOpen: true,
      selectedPatientId: "a1111111-1111-1111-1111-111111111111",
    });
    vi.spyOn(copilotApi, "getPatientSummary").mockRejectedValue(new Error("503"));

    render(<CopilotSidePanel />);

    fireEvent.click(screen.getByText("Summary"));
    fireEvent.click(screen.getByRole("button", { name: /generate sbar summary/i }));

    expect(
      await screen.findByText("Copilot couldn't generate a summary just now.")
    ).toBeInTheDocument();
  });
});
