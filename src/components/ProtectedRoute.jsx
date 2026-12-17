
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import {
  getToken,
  getCurrentUser,
  sendHeartbeat,
  logout,
} from "../services/api";

// Safely retrieve the user's role from the API response.
function getRoleName(user) {
  const role = user?.role;

  if (typeof role === "string") {
    return role.toLowerCase();
  }

  if (role && typeof role.name === "string") {
    return role.name.toLowerCase();
  }

  if (typeof user?.role_name === "string") {
    return user.role_name.toLowerCase();
  }

  return "";
}

function ProtectedRoute({ children, allowedRole }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let isMounted = true;
    let heartbeatInterval;

    const verifyAuthentication = async () => {
      const token = getToken();

      // No token means the visitor is not authenticated.
      if (!token) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }

        return;
      }

      try {
        // Verify the token and retrieve the current user.
        const currentUser = await getCurrentUser();

        if (!isMounted) return;

        setUser(currentUser);

        // Record user activity immediately.
        sendHeartbeat().catch((error) => {
          console.error(
            "Initial heartbeat failed:",
            error.message
          );
        });

        // Continue recording activity every 60 seconds.
        heartbeatInterval = setInterval(() => {
          sendHeartbeat().catch((error) => {
            console.error(
              "Heartbeat failed:",
              error.message
            );
          });
        }, 60 * 1000);

      } catch (error) {
        console.error(
          "Authentication verification failed:",
          error.message
        );

        // Clear invalid authentication information.
        logout();

        if (isMounted) {
          setUser(null);
        }

      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyAuthentication();

    // Clean up the heartbeat interval when the route unmounts.
    return () => {
      isMounted = false;

      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
      }
    };
  }, []);

  // Show loading while authentication is being verified.
  if (loading) {
    return (
      <div className="protected-route-loading">
        <p>Verifying your account...</p>
      </div>
    );
  }

  // Determine which role is required for this route.
  const requiredRole =
    typeof allowedRole === "string"
      ? allowedRole.toLowerCase()
      : "";

  // Redirect unauthenticated visitors to the correct login page.
  if (!user) {
    const loginPath =
      requiredRole === "admin"
        ? "/adminlogin"
        : "/login";

    return <Navigate to={loginPath} replace />;
  }

  // Retrieve the verified role from the backend response.
  const userRole = getRoleName(user);

  // Reject accounts without a recognized role.
  if (!["user", "admin"].includes(userRole)) {
    logout();

    return <Navigate to="/login" replace />;
  }

  // Prevent users from accessing administrator routes.
  if (requiredRole === "admin" && userRole !== "admin") {
    return <Navigate to="/user" replace />;
  }

  // Prevent administrators from accessing user routes.
  if (requiredRole === "user" && userRole !== "user") {
    return <Navigate to="/admin" replace />;
  }

  // Authentication and role verification passed.
  return children;
}

export default ProtectedRoute;
