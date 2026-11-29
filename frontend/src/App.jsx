/**
 * Root application router and provider tree.
 *
 * Providers are ordered outer-to-inner as:
 * ErrorBoundary -> AuthProvider -> QueryClientProvider -> SocketProvider -> RealtimeBridge.
 * All workspace routes are code-split via React.lazy + Suspense to minimize initial load size.
 */
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import RealtimeBridge from "./services/websocket/RealtimeBridge";
import { queryClient } from "./services/queryClient";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AppShell from "./components/layout/AppShell";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const RoleDashboard = lazy(() => import("./pages/RoleDashboard"));
const Overview = lazy(() => import("./pages/Overview"));
const PatientList = lazy(() => import("./pages/PatientList"));
const PatientWorkspace = lazy(() => import("./pages/PatientWorkspace"));
const TimelinePage = lazy(() => import("./pages/TimelinePage"));
const MedicationsPage = lazy(() => import("./pages/MedicationsPage"));
const TasksPage = lazy(() => import("./pages/TasksPage"));
const ShiftHandoffsPage = lazy(() => import("./pages/ShiftHandoffsPage"));
const AuditPanel = lazy(() => import("./pages/dashboards/AuditPanel"));
const NurseDashboard = lazy(() => import("./pages/dashboards/NurseDashboard"));
const FamilyDashboard = lazy(() => import("./pages/dashboards/FamilyDashboard"));
const PatientDashboard = lazy(() => import("./pages/dashboards/PatientDashboard"));
const VideoVerificationPage = lazy(() => import("./pages/VideoVerificationPage"));

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-xs font-medium text-[var(--text-muted)]">
      Loading workspace…
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <SocketProvider>
            <RealtimeBridge />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    {/* Role-based default landing */}
                    <Route path="/" element={<RoleDashboard />} />

                    {/* Clinical staff routes */}
                    <Route path="/overview" element={<Overview />} />
                    <Route path="/patients" element={<PatientList />} />
                    <Route path="/patients/:patientId" element={<PatientWorkspace />} />
                    <Route path="/timeline" element={<TimelinePage />} />
                    <Route path="/medications" element={<MedicationsPage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/handoffs" element={<ShiftHandoffsPage />} />
                    <Route path="/nurse-dashboard" element={<NurseDashboard />} />

                    {/* Family/Caregiver routes */}
                    <Route path="/family" element={<FamilyDashboard />} />

                    {/* Patient routes */}
                    <Route path="/my-care" element={<PatientDashboard />} />
                    <Route
                      path="/verify-medication"
                      element={<VideoVerificationPage />}
                    />

                    {/* Admin routes */}
                    <Route path="/audit" element={<AuditPanel />} />
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </SocketProvider>
        </QueryClientProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
