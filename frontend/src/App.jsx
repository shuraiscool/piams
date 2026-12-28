import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { ROLES } from './utils/constants';
import { getDashboardPath } from './utils/formatters';

import AppShell from './components/layout/AppShell';
import ProtectedRoute from './components/layout/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TrackTicketPage from './pages/TrackTicketPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';

import CitizenDashboard from './pages/citizen/CitizenDashboard';
import ReportIssuePage from './pages/citizen/ReportIssuePage';
import MyComplaintsPage from './pages/citizen/MyComplaintsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AssetsPage from './pages/admin/AssetsPage';
import AssetDetailPage from './pages/admin/AssetDetailPage';
import ComplaintsManagePage from './pages/admin/ComplaintsManagePage';
import TaskAssignmentPage from './pages/admin/TaskAssignmentPage';
import UsersManagePage from './pages/admin/UsersManagePage';
import ReportsPage from './pages/admin/ReportsPage';
import ActivityLogsPage from './pages/admin/ActivityLogsPage';

import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerTasksPage from './pages/worker/WorkerTasksPage';
import WorkerHistoryPage from './pages/worker/WorkerHistoryPage';

import ComplaintDetailPage from './pages/shared/ComplaintDetailPage';
import MapExplorerPage from './pages/shared/MapExplorerPage';
import SearchResultsPage from './pages/shared/SearchResultsPage';

function DashboardRedirect() {
  const { user } = useAuth();
  return <Navigate to={getDashboardPath(user?.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/track" element={<TrackTicketPage />} />

      {/* Authenticated shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardRedirect />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/map" element={<MapExplorerPage />} />
        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
        <Route path="/assets/:id" element={<AssetDetailPage />} />

        {/* Citizen routes */}
        <Route
          path="/citizen/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <CitizenDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/report"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN, ROLES.ADMIN]}>
              <ReportIssuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/complaints"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <MyComplaintsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/assets"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AssetsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/complaints"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <ComplaintsManagePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/assignments"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <TaskAssignmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <UsersManagePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/activity-logs"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <ActivityLogsPage />
            </ProtectedRoute>
          }
        />

        {/* Field worker routes */}
        <Route
          path="/worker/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.WORKER]}>
              <WorkerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/tasks"
          element={
            <ProtectedRoute allowedRoles={[ROLES.WORKER]}>
              <WorkerTasksPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/history"
          element={
            <ProtectedRoute allowedRoles={[ROLES.WORKER]}>
              <WorkerHistoryPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
