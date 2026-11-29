import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import TasksPage from "./TasksPage";
import * as AuthContextModule from "../context/AuthContext";
import { getTasks, startTask } from "../services/taskApi";

vi.mock("../services/taskApi", () => ({
  getTasks: vi.fn(),
  startTask: vi.fn(),
  completeTask: vi.fn(),
}));

describe("TasksPage component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "3", role: "NURSE" },
    });
  });

  it("loads and filters clinical tasks by status", async () => {
    getTasks.mockResolvedValue([
      { id: "t1", title: "Administer IV Furosemide", status: "PENDING", patientName: "Ramesh Kumar" },
      { id: "t2", title: "Wound Dressing Check", status: "COMPLETED", patientName: "Rajesh Patel" },
    ]);

    render(<TasksPage />);

    expect(await screen.findByText("Wound Dressing Check")).toBeInTheDocument();
    expect(screen.getByText("Administer IV Furosemide")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "COMPLETED" }));
    expect(screen.queryByText("Administer IV Furosemide")).not.toBeInTheDocument();
    expect(screen.getByText("Wound Dressing Check")).toBeInTheDocument();
  });

  it("updates task status when Start Task is clicked", async () => {
    getTasks.mockResolvedValue([
      { id: "t1", title: "Check Blood Sugar", status: "PENDING", patientName: "Ramesh Kumar" },
    ]);
    startTask.mockResolvedValue({ status: "IN_PROGRESS" });

    render(<TasksPage />);

    const startBtn = await screen.findByRole("button", { name: /start task/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(startTask).toHaveBeenCalledWith("t1");
      expect(screen.getByText("IN_PROGRESS")).toBeInTheDocument();
    });
  });
});
