
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";

import "./App.css";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const UserPage = lazy(() => import("./pages/UserPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));

const AdminManagementPage = lazy(
  () => import("./pages/AdminManagementPage")
);

const AdminVegetablesPage = lazy(
  () => import("./pages/AdminVegetablesPage")
);

const AdminCorrectionRequestsPage = lazy(
  () => import("./pages/AdminCorrectionRequestsPage")
);

const AdminAnalyticsPage = lazy(
  () => import("./pages/AdminAnalyticsPage")
);

const CustomerInformationPage = lazy(
  () => import("./pages/CustomerInformationPage")
);

function PageLoader() {
  return (
    <div
      className="app-loading"
      role="status"
      aria-live="polite"
    >
      <div
        className="loading-spinner"
        aria-hidden="true"
      />

      <h2>FreshFlow</h2>

      <p>Preparing your dashboard...</p>
    </div>
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* PUBLIC PAGES */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        {/* USER LOGIN */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* SEPARATE ADMINISTRATOR LOGIN */}

        <Route
          path="/adminlogin"
          element={<Login adminOnly />}
        />

        {/* USER REGISTRATION */}

        <Route
          path="/register"
          element={<Register />}
        />

        {/* USER DASHBOARD ROUTES */}

        <Route
          path="/user"
          element={
            <ProtectedRoute allowedRole="user">
              <UserPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/user/history"
          element={
            <ProtectedRoute allowedRole="user">
              <UserPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/user/trends"
          element={
            <ProtectedRoute allowedRole="user">
              <UserPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/user/customers"
          element={
            <ProtectedRoute allowedRole="user">
              <UserPage />
            </ProtectedRoute>
          }
        />

        {/* ADMINISTRATOR DASHBOARD ROUTES */}

        <Route
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >

          <Route
            path="/admin"
            element={<AdminPage />}
          />

          <Route
            path="/admin/administrators"
            element={<AdminManagementPage />}
          />

          <Route
            path="/admin/vegetables"
            element={<AdminVegetablesPage />}
          />

          <Route
            path="/admin/corrections"
            element={<AdminCorrectionRequestsPage />}
          />

          <Route
            path="/admin/analytics"
            element={<AdminAnalyticsPage />}
          />

          <Route
            path="/admin/customers"
            element={<CustomerInformationPage />}
          />

        </Route>

        {/* UNKNOWN ROUTES */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </Suspense>
  );
}

export default App;
