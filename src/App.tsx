import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { EmailVerificationBanner } from "./components/EmailVerificationBanner";

// Public Pages
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

// Citizen Module Pages
import { CitizenDashboard } from "./pages/CitizenDashboard";
import { ReportIssuePage } from "./pages/ReportIssuePage";
import { MyReportsPage } from "./pages/MyReportsPage";
import { ReportTrackingPage } from "./pages/ReportTrackingPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { IssueDetailsPage } from "./pages/IssueDetailsPage";
import { ProfilePage } from "./pages/ProfilePage";

// Authority & Admin Module Pages
import { AuthorityDashboard } from "./pages/AuthorityDashboard";
import { AuthorityIssuesPage } from "./pages/AuthorityIssuesPage";
import { AuthorityMapPage } from "./pages/AuthorityMapPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AllIssuesPage } from "./pages/AllIssuesPage";
import { AdminAnalyticsPage } from "./pages/AdminAnalyticsPage";
import { AdminFeedbackPage } from "./pages/AdminFeedbackPage";
import { CategoryManagementPage } from "./pages/CategoryManagementPage";
import { UserManagementPage } from "./pages/UserManagementPage";
import { AuthorityManagementPage } from "./pages/AuthorityManagementPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <EmailVerificationBanner />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Citizen Module Routes */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "ADMIN"]}>
                  <CitizenDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/my-reports"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "ADMIN"]}>
                  <MyReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/tracking"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "ADMIN"]}>
                  <ReportTrackingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/notifications"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "ADMIN"]}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/report-issue"
              element={
                <ProtectedRoute allowedRoles={["CITIZEN", "AUTHORITY", "ADMIN"]}>
                  <ReportIssuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/issues/:id"
              element={
                <ProtectedRoute>
                  <IssueDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Authority Module Routes */}
            <Route
              path="/authority"
              element={
                <ProtectedRoute allowedRoles={["AUTHORITY", "ADMIN"]}>
                  <AuthorityDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/authority/assigned"
              element={
                <ProtectedRoute allowedRoles={["AUTHORITY", "ADMIN"]}>
                  <AuthorityDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/authority/issues"
              element={
                <ProtectedRoute allowedRoles={["AUTHORITY", "ADMIN"]}>
                  <AuthorityIssuesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/authority/map"
              element={
                <ProtectedRoute allowedRoles={["AUTHORITY", "ADMIN"]}>
                  <AuthorityMapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/authority/notifications"
              element={
                <ProtectedRoute allowedRoles={["AUTHORITY", "ADMIN"]}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Module Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/issues"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AllIssuesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/authorities"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AuthorityManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <CategoryManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/feedback"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AdminFeedbackPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notifications"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
