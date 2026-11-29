import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";
import * as AuthContextModule from "../context/AuthContext";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe("Login page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    global.fetch = vi.fn(() => Promise.resolve({ ok: true }));
  });

  it("renders email, password inputs, Sign in, and Enter Demo buttons", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({ login: vi.fn() });
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
    expect(screen.getByPlaceholderText("doctor1@careflow.ai")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("••••••••••••")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /enter demo/i })).toBeInTheDocument();
  });

  it("submits credentials and navigates on successful login", async () => {
    const loginMock = vi.fn().mockResolvedValue({ id: "1", role: "DOCTOR" });
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({ login: loginMock });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("doctor1@careflow.ai"), {
      target: { value: "doctor1@careflow.ai" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••••••"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith("doctor1@careflow.ai", "password123");
      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    });
  });

  it("displays backend error message on 401 invalid credentials", async () => {
    const loginMock = vi.fn().mockRejectedValue({
      response: { status: 401, data: { message: "Invalid email or password" } },
    });
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({ login: loginMock });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("doctor1@careflow.ai"), {
      target: { value: "bad@careflow.ai" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••••••"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
  });

  it("displays cold-start guidance when request times out", async () => {
    const loginMock = vi.fn().mockRejectedValue({ code: "ECONNABORTED" });
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({ login: loginMock });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("doctor1@careflow.ai"), {
      target: { value: "doctor1@careflow.ai" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••••••"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/spinning up from idle/i)).toBeInTheDocument();
  });

  it("opens demo role selector when clicking Enter Demo", () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({ login: vi.fn() });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /enter demo/i }));
    expect(screen.getByText("Dr. Aarav Sharma")).toBeInTheDocument();
    expect(screen.getByText("Nurse Ananya Iyer")).toBeInTheDocument();
    expect(screen.getByText("Sunita Verma")).toBeInTheDocument();
    expect(screen.getByText("Ramesh Kumar")).toBeInTheDocument();
  });
});
