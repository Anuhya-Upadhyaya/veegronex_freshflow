
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";

import "./App.css";

// ============================================================
// LAZY-LOADED PAGES
// ============================================================

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));

const UserPage = lazy(() => import("./pages/UserPage"));


const AdminPage = lazy(() => import("./pages/AdminPage"));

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

// ============================================================
// LOADING SCREEN
// ============================================================

function PageLoader() {
  return (
    <div className="app-loading" role="status" aria-live="polite">
      <div className="loading-spinner" aria-hidden="true" />
      <h2>FreshFlow</h2>
      <p>Preparing your dashboard...</p>
    </div>
  );
}

// ============================================================
// APPLICATION ROUTES
// ============================================================

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* ==================================================
            PUBLIC PAGES
        ================================================== */}

        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* ==================================================
            EMPLOYEE PORTAL
        ================================================== */}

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


        {/* ==================================================
            ADMIN PORTAL
        ================================================== */}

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


        {/* ==================================================
            UNKNOWN ROUTES
        ================================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </Suspense>
  );
}

export default App;
