
const API_BASE_URL = "/api/v1";

// ============================================================
// AUTHENTICATION TOKEN MANAGEMENT
// ============================================================

export const getToken = () => {
  return localStorage.getItem("access_token");
};

export const saveToken = (token) => {
  if (!token || typeof token !== "string") {
    throw new Error("A valid authentication token is required.");
  }

  localStorage.setItem("access_token", token);
};

export const logout = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("portal_role");
};

// ============================================================
// SAFE ERROR MESSAGE NORMALIZATION
// ============================================================

const getErrorMessage = (detail) => {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item === "object") {
          const message =
            typeof item.msg === "string"
              ? item.msg
              : typeof item.message === "string"
                ? item.message
                : "Validation error";

          const location = Array.isArray(item.loc)
            ? item.loc
                .filter((part) =>
                  ["string", "number"].includes(typeof part)
                )
                .join(" → ")
            : "";

          return location ? `${location}: ${message}` : message;
        }

        return "Invalid input";
      })
      .join("; ");
  }

  if (detail && typeof detail === "object") {
    if (typeof detail.message === "string") {
      return detail.message;
    }

    if (typeof detail.msg === "string") {
      return detail.msg;
    }

    if (typeof detail.error === "string") {
      return detail.error;
    }

    return "The server returned an unexpected error.";
  }

  return "Something went wrong while communicating with the server.";
};

// ============================================================
// COMMON API REQUEST HANDLER
// ============================================================

const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    Accept: "application/json",
    ...(options.body
      ? { "Content-Type": "application/json" }
      : {}),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to connect to the server. Check your internet connection and make sure the backend is running."
    );
  }

  let data = null;

  if (response.status !== 204) {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      try {
        const responseText = await response.text();
        data = responseText
          ? { detail: responseText }
          : null;
      } catch {
        data = null;
      }
    }
  }

  if (!response.ok) {
    const message = getErrorMessage(data?.detail ?? data);

    if (response.status === 401) {
      throw new Error(
        message || "Your session has expired. Please log in again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        message || "You do not have permission to perform this action."
      );
    }

    if (response.status === 404) {
      throw new Error(
        message || "The requested resource was not found."
      );
    }

    throw new Error(message);
  }

  return data;
};

// ============================================================
// AUTHENTICATION
// ============================================================

export const loginUser = async (email, password) => {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });
};

// Request a password-reset OTP for the supplied email address.
export const requestPasswordResetOTP = async (email) => {
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail) {
    throw new Error("Enter your email address.");
  }

  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email: normalizedEmail }),
  });
};

// Verify the OTP and save the user's new password.
export const resetPasswordWithOTP = async ({
  email,
  otp,
  new_password,
}) => {
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const normalizedOTP = typeof otp === "string" ? otp.trim() : "";

  if (!normalizedEmail) {
    throw new Error("Enter your email address.");
  }

  if (!/^\d{6}$/.test(normalizedOTP)) {
    throw new Error("Enter the six-digit OTP sent to your email.");
  }

  if (
    typeof new_password !== "string" ||
    new_password.length < 8 ||
    new_password.length > 128
  ) {
    throw new Error("Password must contain between 8 and 128 characters.");
  }

  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      email: normalizedEmail,
      otp: normalizedOTP,
      new_password,
    }),
  });
};

// Admin registration is intentionally not permitted.

export const registerUser = async ({
  full_name,
  username,
  email,
  phone,
  password,
  confirm_password,
  role = "user",
}) => {
  if (!["user", "customer"].includes(role)) {
    throw new Error("Invalid registration role.");
  }

  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      full_name,
      username,
      email,
      phone,
      password,
      confirm_password,
      role,
    }),
  });
};

export const getCurrentUser = async () => {
  return apiRequest("/auth/me", {
    method: "GET",
  });
};

// ============================================================
// ONLINE SESSION MANAGEMENT
// ============================================================

export const sendHeartbeat = async () => {
  return apiRequest("/auth/heartbeat", {
    method: "POST",
  });
};

export const logoutUser = async () => {
  return apiRequest("/auth/logout", {
    method: "POST",
  });
};

export const getOnlineUsersCount = async () => {
  return apiRequest("/admin/users/online-count", {
    method: "GET",
  });
};

// ============================================================
// ADMIN — USER MANAGEMENT
// ============================================================

export const getAllUsers = async () => {
  return apiRequest("/admin/users", {
    method: "GET",
  });
};

export const approveUser = async (userId) => {
  return apiRequest(`/admin/users/${userId}/approve`, {
    method: "POST",
  });
};

export const deleteUser = async (userId) => {
  return apiRequest(`/admin/users/${userId}`, {
    method: "DELETE",
  });
};

// ============================================================
// ADMIN — ADMINISTRATOR MANAGEMENT
// ============================================================

export const getAdministrators = async () => {
  return apiRequest("/admin/admins", {
    method: "GET",
  });
};

export const createAdministrator = async ({
  full_name,
  username,
  email,
  phone,
  password,
  confirm_password,
}) => {
  return apiRequest("/admin/admins", {
    method: "POST",
    body: JSON.stringify({
      full_name,
      username,
      email,
      phone,
      password,
      confirm_password,
    }),
  });
};

// Delete an existing administrator account.
export const deleteAdministrator = async (adminId) => {
  if (!Number.isInteger(Number(adminId)) || Number(adminId) <= 0) {
    throw new Error("Invalid administrator ID.");
  }

  return apiRequest(`/admin/admins/${Number(adminId)}`, {
    method: "DELETE",
  });
};

// Update an existing administrator's email.
// The backend must preserve the existing account identity.

export const updateAdministratorEmail = async (adminId, email) => {
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!Number.isInteger(Number(adminId)) || Number(adminId) <= 0) {
    throw new Error("Invalid administrator ID.");
  }

  if (
    !normalizedEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new Error("Enter a valid email address.");
  }

  return apiRequest(`/admin/admins/${adminId}/email`, {
    method: "PATCH",
    body: JSON.stringify({
      email: normalizedEmail,
    }),
  });
};

// ============================================================
// USER — PRICE ENTRIES
// ============================================================

export const createPriceEntry = async ({
  vegetable,
  price,
  unit,
  notes,
}) => {
  return apiRequest("/entries", {
    method: "POST",
    body: JSON.stringify({
      vegetable,
      price,
      unit,
      notes,
    }),
  });
};

export const getMyPriceEntries = async () => {
  return apiRequest("/entries/mine", {
    method: "GET",
  });
};

export const getMyPriceTrends = async (vegetable) => {
  const query = new URLSearchParams({ vegetable });

  return apiRequest(
    `/entries/mine/price-trends?${query.toString()}`,
    { method: "GET" }
  );
};

// ============================================================
// ADMIN — PRICE ENTRY HISTORY AND SUMMARY
// ============================================================

export const getEntrySummary = async () => {
  return apiRequest("/admin/entries/summary", {
    method: "GET",
  });
};

export const getUserPriceEntries = async (userId) => {
  return apiRequest(`/admin/users/${userId}/entries`, {
    method: "GET",
  });
};

// ============================================================
// VEGETABLE MANAGEMENT
// ============================================================

export const getActiveVegetables = async () => {
  return apiRequest("/vegetables", {
    method: "GET",
  });
};

export const getAllVegetables = async () => {
  return apiRequest("/admin/vegetables", {
    method: "GET",
  });
};

export const createVegetable = async ({
  name,
  category,
  unit,
}) => {
  return apiRequest("/admin/vegetables", {
    method: "POST",
    body: JSON.stringify({
      name,
      category: category || null,
      unit,
    }),
  });
};

export const setVegetableActive = async (
  vegetableId,
  isActive
) => {
  return apiRequest(
    `/admin/vegetables/${vegetableId}/status?is_active=${isActive}`,
    { method: "PATCH" }
  );
};

export const getVegetableTrends = async (vegetableId) => {
  return apiRequest(
    `/admin/vegetables/${vegetableId}/trends`,
    { method: "GET" }
  );
};

// ============================================================
// ADMIN — COMPLETE PRICE ENTRY LOG
// ============================================================

export const getAllPriceEntries = async () => {
  return apiRequest("/admin/entries", {
    method: "GET",
  });
};

// ============================================================
// ADMIN — PRICE ANALYTICS
// ============================================================

export const getPriceAnalytics = async ({
  start_date = "",
  end_date = "",
  vegetable = "",
} = {}) => {
  const params = new URLSearchParams();

  if (start_date) params.set("start_date", start_date);
  if (end_date) params.set("end_date", end_date);
  if (vegetable) params.set("vegetable", vegetable);

  const query = params.toString();

  return apiRequest(
    `/admin/analytics${query ? `?${query}` : ""}`,
    { method: "GET" }
  );
};

// ============================================================
// USER — VEGETABLE PRICE CORRECTION REQUESTS
// ============================================================

export const createPriceCorrectionRequest = async (
  entryId,
  { proposed_price, proposed_notes, reason }
) => {
  return apiRequest(`/entries/${entryId}/correction-requests`, {
    method: "POST",
    body: JSON.stringify({
      proposed_price,
      proposed_notes,
      reason,
    }),
  });
};

export const getMyCorrectionRequests = async () => {
  return apiRequest("/entries/correction-requests/mine", {
    method: "GET",
  });
};

// ============================================================
// ADMIN — VEGETABLE PRICE CORRECTION REQUESTS
// ============================================================

export const getCorrectionRequests = async (
  requestStatus = "pending"
) => {
  const query = requestStatus
    ? `?request_status=${encodeURIComponent(requestStatus)}`
    : "";

  return apiRequest(
    `/admin/correction-requests${query}`,
    { method: "GET" }
  );
};

export const decideCorrectionRequest = async (
  requestId,
  decision,
  admin_note = ""
) => {
  return apiRequest(
    `/admin/correction-requests/${requestId}/decision`,
    {
      method: "PATCH",
      body: JSON.stringify({
        decision,
        admin_note,
      }),
    }
  );
};

// ============================================================
// CUSTOMER SUBMISSIONS
// ============================================================

export const createCustomerSubmission = async (customer) => {
  return apiRequest("/customers", {
    method: "POST",
    body: JSON.stringify(customer),
  });
};

// ============================================================
// USER — MY CUSTOMER SUBMISSIONS
// ============================================================

export const getMyCustomerSubmissions = async () => {
  return apiRequest("/customers/mine", {
    method: "GET",
  });
};

// ============================================================
// USER — CUSTOMER ADDITIONAL WAREHOUSE LOCATIONS
// ============================================================

export const createCustomerWarehouse = async (
  customerId,
  { name, location }
) => {
  return apiRequest(`/customers/${customerId}/warehouses`, {
    method: "POST",
    body: JSON.stringify({
      name,
      location,
    }),
  });
};

export const getCustomerWarehouses = async (customerId) => {
  return apiRequest(`/customers/${customerId}/warehouses`, {
    method: "GET",
  });
};

// ============================================================
// USER — CUSTOMER ORDER REQUESTS
// ============================================================

export const createCustomerOrderRequest = async (
  customerId,
  {
    vegetable_name,
    quantity_kg,
    warehouse_id = null,
    delivery_location = "",
  }
) => {
  return apiRequest(`/customers/${customerId}/orders`, {
    method: "POST",
    body: JSON.stringify({
      vegetable_name,
      quantity_kg,
      warehouse_id,
      delivery_location,
    }),
  });
};

export const getCustomerOrderRequests = async (customerId) => {
  return apiRequest(`/customers/${customerId}/orders`, {
    method: "GET",
  });
};

// ============================================================
// USER — CUSTOMER CORRECTION REQUESTS
// ============================================================

export const createCustomerCorrectionRequest = async (
  customerId,
  { proposed_details, reason }
) => {
  return apiRequest(
    `/customers/${customerId}/correction-requests`,
    {
      method: "POST",
      body: JSON.stringify({
        proposed_details,
        reason,
      }),
    }
  );
};

export const getMyCustomerCorrectionRequests = async () => {
  return apiRequest("/customers/correction-requests/mine", {
    method: "GET",
  });
};

// ============================================================
// CUSTOMER PROFILE
// ============================================================

export const getMyCustomerProfile = async () => {
  return apiRequest("/customers/me", {
    method: "GET",
  });
};

export const saveMyCustomerProfile = async (profile) => {
  return apiRequest("/customers/me", {
    method: "PUT",
    body: JSON.stringify(profile),
  });
};

// ============================================================
// ADMIN — CUSTOMER INFORMATION
// ============================================================

export const getAllCustomerProfiles = async () => {
  return apiRequest("/admin/customers", {
    method: "GET",
  });
};

// ============================================================
// ADMIN — CUSTOMER STATUS AND ACTIVITY
// ============================================================

export const updateCustomerStatus = async (
  customerId,
  newStatus,
  adminPassword
) => {
  return apiRequest(`/admin/customers/${customerId}/status`, {
    method: "PUT",
    body: JSON.stringify({
      status: newStatus,
      admin_password: adminPassword,
    }),
  });
};

export const getCustomerActivity = async (customerId) => {
  return apiRequest(`/admin/customers/${customerId}/activity`, {
    method: "GET",
  });
};

// ============================================================
// ADMIN — CUSTOMER ADDITIONAL LOCATIONS
// ============================================================

export const getAdminCustomerWarehouses = async (customerId) => {
  if (
    !Number.isInteger(Number(customerId)) ||
    Number(customerId) <= 0
  ) {
    throw new Error(
      "Additional locations are available only for customer submissions."
    );
  }

  return apiRequest(
    `/admin/customers/${customerId}/warehouses`,
    { method: "GET" }
  );
};

// ============================================================
// ADMIN — CUSTOMER EXCEL DOWNLOAD
// ============================================================

export const downloadCustomerExcel = async (customerId) => {
  if (
    !Number.isInteger(Number(customerId)) ||
    Number(customerId) === 0
  ) {
    throw new Error("Invalid customer ID.");
  }

  const token = getToken();

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}/admin/customers/${customerId}/export`,
      {
        method: "GET",
        headers: {
          Accept:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      }
    );
  } catch {
    throw new Error(
      "Unable to connect to the server. Make sure the backend is running."
    );
  }

  if (!response.ok) {
    let message = "Unable to download the customer Excel file.";

    try {
      const data = await response.json();
      message = getErrorMessage(data?.detail ?? data);
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `FreshFlow_Customer_${customerId}.xlsx`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
};

// ============================================================
// ADMIN — CUSTOMER CORRECTION REQUESTS
// ============================================================

export const getCustomerCorrectionRequests = async (
  requestStatus = "pending"
) => {
  const query = requestStatus
    ? `?request_status=${encodeURIComponent(requestStatus)}`
    : "";

  return apiRequest(
    `/admin/customer-correction-requests${query}`,
    { method: "GET" }
  );
};

export const decideCustomerCorrectionRequest = async (
  requestId,
  decision,
  admin_note = ""
) => {
  return apiRequest(
    `/admin/customer-correction-requests/${requestId}/decision`,
    {
      method: "PATCH",
      body: JSON.stringify({
        decision,
        admin_note,
      }),
    }
  );
};

// ============================================================
// NOTIFICATIONS
// ============================================================

export const getNotifications = () => {
  return apiRequest("/notifications", {
    method: "GET",
  });
};

export const getUnreadNotificationCount = () => {
  return apiRequest("/notifications/unread-count", {
    method: "GET",
  });
};

export const markNotificationRead = (notificationId) => {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: "POST",
  });
};

export const markAllNotificationsRead = () => {
  return apiRequest("/notifications/read-all", {
    method: "POST",
  });
};
