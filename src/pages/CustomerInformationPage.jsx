
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import {
  getAllCustomerProfiles,
  getCustomerCorrectionRequests,
  decideCustomerCorrectionRequest,
  getAdminCustomerWarehouses,
  downloadCustomerExcel,
  updateCustomerStatus,
  getCustomerActivity,
} from "../services/api";

import "./CustomerInformationPage.css";

// ============================================================
// CUSTOMER CORRECTION FIELD LABELS
// ============================================================

const correctionFieldLabels = {
  contact_name: "Customer Name",
  organization: "Company / Shop",
  customer_type: "Customer Type",
  phone: "Mobile Number",
  email: "Customer Email",
  designation: "Designation",
  country: "Country",
  state: "State",
  city: "City",
  locality: "Locality / Area",
  street_address: "Street Address",
  postal_code: "Postal Code",
  latitude: "Latitude",
  longitude: "Longitude",
  vegetables: "Vegetables Required",
  expected_quantity: "Expected Quantity",
  purchasing_frequency: "Purchase Frequency",
  delivery_instructions: "Delivery Instructions",
  additional_notes: "Additional Requirements",
};

// ============================================================
// SHARED HELPERS
// ============================================================

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
};

const formatDate = (dateValue) => {
  if (!dateValue) return "—";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatStatus = (status) => {
  if (!status) return "Not Sent";

  return String(status)
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getChangedFields = (request) => {
  const original = request.original_details || {};
  const proposed = request.proposed_details || {};

  const keys = new Set([
    ...Object.keys(original),
    ...Object.keys(proposed),
  ]);

  return Array.from(keys)
    .filter((key) => {
      if (!correctionFieldLabels[key]) return false;

      return (
        formatValue(original[key]) !==
        formatValue(proposed[key])
      );
    })
    .map((key) => ({
      key,
      label: correctionFieldLabels[key],
      original: formatValue(original[key]),
      proposed: formatValue(proposed[key]),
    }));
};

const isRealCustomerSubmission = (customer) => {
  return (
    customer &&
    Number.isInteger(Number(customer.id)) &&
    Number(customer.id) > 0
  );
};

// ============================================================
// STATUS TIMESTAMP HELPER
// ============================================================

const getLatestStatusUpdate = (history) => {
  if (!Array.isArray(history) || history.length === 0) {
    return null;
  }

  const sortedHistory = [...history].sort((a, b) => {
    const firstDate = new Date(a.changed_at).getTime();
    const secondDate = new Date(b.changed_at).getTime();

    const safeFirstDate = Number.isNaN(firstDate) ? 0 : firstDate;
    const safeSecondDate = Number.isNaN(secondDate) ? 0 : secondDate;

    return safeFirstDate - safeSecondDate;
  });

  return sortedHistory[sortedHistory.length - 1];
};

// ============================================================
// COMPONENT
// ============================================================

export default function CustomerInformationPage() {
  const navigate = useNavigate();

  // CUSTOMER DIRECTORY

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [statusError, setStatusError] = useState("");

  // CUSTOMER ADDITIONAL LOCATIONS

  const [customerWarehouses, setCustomerWarehouses] = useState([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [warehousesError, setWarehousesError] = useState("");

  // CUSTOMER STATUS INFORMATION

  const [customerActivity, setCustomerActivity] = useState(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");

  // EXCEL DOWNLOAD

  const [downloadingCustomerId, setDownloadingCustomerId] =
    useState(null);
  const [downloadError, setDownloadError] = useState("");

  // CUSTOMER CORRECTION REQUESTS

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestError, setRequestError] = useState("");
  const [requestStatus, setRequestStatus] = useState("pending");
  const [processingRequestId, setProcessingRequestId] = useState(null);
  const [adminNotes, setAdminNotes] = useState({});

  // ==========================================================
  // LOAD CUSTOMER DIRECTORY
  // ==========================================================

  const loadCustomers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getAllCustomerProfiles();

      if (!Array.isArray(data)) {
        throw new Error(
          "The server returned an invalid customer list."
        );
      }

      setCustomers(data);
    } catch (err) {
      setError(
        err?.message || "Unable to load customer information."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================================
  // LOAD CUSTOMER CORRECTION REQUESTS
  // ==========================================================

  const loadCorrectionRequests = useCallback(async () => {
    try {
      setRequestsLoading(true);
      setRequestError("");

      const data = await getCustomerCorrectionRequests(
        requestStatus
      );

      if (!Array.isArray(data)) {
        throw new Error(
          "The server returned an invalid correction request list."
        );
      }

      setRequests(data);
    } catch (err) {
      setRequestError(
        err?.message ||
          "Unable to load customer correction requests."
      );
    } finally {
      setRequestsLoading(false);
    }
  }, [requestStatus]);

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    loadCorrectionRequests();
  }, [loadCorrectionRequests]);

  // ==========================================================
  // REFRESH BOTH SECTIONS
  // ==========================================================

  const refreshAll = async () => {
    await Promise.all([
      loadCustomers(true),
      loadCorrectionRequests(),
    ]);
  };

  // ==========================================================
  // CUSTOMER LOCATION
  // ==========================================================

  const getCustomerLocation = (customer) => {
    return [
      customer.street_address,
      customer.locality,
      customer.city,
      customer.state,
      customer.country,
      customer.postal_code,
    ]
      .filter(
        (value) =>
          value &&
          String(value).trim() !== "" &&
          String(value).trim() !== "Not provided"
      )
      .join(", ");
  };

  // ==========================================================
  // CUSTOMER DIRECTORY SEARCH
  // ==========================================================

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) => {
      const searchableFields = [
        customer.contact_name,
        customer.organization,
        customer.customer_type,
        customer.phone,
        customer.alternate_phone,
        customer.email,
        customer.user_email,
        customer.user_full_name,
        getCustomerLocation(customer),
      ];

      return searchableFields.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [customers, search]);

  // ==========================================================
  // LOAD ADDITIONAL LOCATIONS FOR SELECTED CUSTOMER
  // ==========================================================

  useEffect(() => {
    let isCurrent = true;

    const loadWarehouses = async () => {
      setCustomerWarehouses([]);
      setWarehousesError("");
      setDownloadError("");

      if (!selectedCustomer) {
        setWarehousesLoading(false);
        return;
      }

      // CustomerProfile records have negative IDs and do not
      // have warehouse records linked through customers.id.

      if (!isRealCustomerSubmission(selectedCustomer)) {
        setWarehousesLoading(false);
        return;
      }

      try {
        setWarehousesLoading(true);

        const data = await getAdminCustomerWarehouses(
          selectedCustomer.id
        );

        if (!Array.isArray(data)) {
          throw new Error(
            "The server returned an invalid additional locations list."
          );
        }

        if (isCurrent) {
          setCustomerWarehouses(data);
        }
      } catch (err) {
        if (isCurrent) {
          setWarehousesError(
            err?.message ||
              "Unable to load additional locations."
          );
        }
      } finally {
        if (isCurrent) {
          setWarehousesLoading(false);
        }
      }
    };

    loadWarehouses();

    return () => {
      isCurrent = false;
    };
  }, [selectedCustomer]);

  // ==========================================================
  // LOAD STATUS INFORMATION FOR SELECTED CUSTOMER
  // ==========================================================

  useEffect(() => {
    let isCurrent = true;

    const loadCustomerActivity = async () => {
      setCustomerActivity(null);
      setActivityError("");

      if (!selectedCustomer) {
        setActivityLoading(false);
        return;
      }

      try {
        setActivityLoading(true);

        const data = await getCustomerActivity(
          selectedCustomer.id
        );

        if (isCurrent) {
          setCustomerActivity(data);
        }
      } catch (err) {
        if (isCurrent) {
          setActivityError(
            err?.message ||
              "Unable to load customer status information."
          );
        }
      } finally {
        if (isCurrent) {
          setActivityLoading(false);
        }
      }
    };

    loadCustomerActivity();

    return () => {
      isCurrent = false;
    };
  }, [selectedCustomer?.id]);

  // ==========================================================
  // DOWNLOAD CUSTOMER EXCEL WORKBOOK
  // ==========================================================

  const handleDownloadExcel = async (customer) => {
    try {
      setDownloadingCustomerId(customer.id);
      setDownloadError("");

      await downloadCustomerExcel(customer.id);
    } catch (err) {
      setDownloadError(
        err?.message || "Unable to download the customer Excel file."
      );
    } finally {
      setDownloadingCustomerId(null);
    }
  };

  // ==========================================================
  // UPDATE CUSTOMER STATUS — CONFIRMATION + ADMIN PASSWORD
  // ==========================================================

  const handleStatusChange = async (customer, nextStatus) => {
    const currentStatus = String(
      customer.status || "not sent"
    ).toLowerCase();

    if (nextStatus === currentStatus) return;

    const confirmed = window.confirm(
      `Change ${customer.contact_name || "this customer"} status from "${currentStatus}" to "${nextStatus}"? This change will be recorded in the status history.`
    );

    if (!confirmed) return;

    const adminPassword = window.prompt(
      "Enter your administrator password to confirm this status change:"
    );

    if (adminPassword === null) return;

    if (!adminPassword.trim()) {
      setStatusError(
        "Admin password is required to update status."
      );
      return;
    }

    try {
      setUpdatingStatusId(customer.id);
      setStatusError("");

      await updateCustomerStatus(
        customer.id,
        nextStatus,
        adminPassword
      );

      // Update the directory immediately.

      setCustomers((previous) =>
        previous.map((item) =>
          item.id === customer.id
            ? { ...item, status: nextStatus }
            : item
        )
      );

      // Update the open customer modal.

      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer((previous) =>
          previous
            ? { ...previous, status: nextStatus }
            : previous
        );

        // Refresh the latest status and timestamp.
        // The complete history remains stored for Excel export.

        try {
          setActivityLoading(true);
          setActivityError("");

          const activity = await getCustomerActivity(
            customer.id
          );

          setCustomerActivity(activity);
        } catch (activityErr) {
          setActivityError(
            activityErr?.message ||
              "Status was updated, but the latest status information could not be loaded. Close and reopen the customer details to try again."
          );
        } finally {
          setActivityLoading(false);
        }
      }
    } catch (err) {
      setStatusError(
        err?.message || "Unable to update customer status."
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // ==========================================================
  // APPROVE OR REJECT CORRECTION REQUEST
  // ==========================================================

  const handleCorrectionDecision = async (
    requestId,
    decision
  ) => {
    const action =
      decision === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this customer correction request?`
    );

    if (!confirmed) return;

    try {
      setProcessingRequestId(requestId);
      setRequestError("");

      const admin_note = adminNotes[requestId] || "";

      await decideCustomerCorrectionRequest(
        requestId,
        decision,
        admin_note
      );

      window.alert(
        decision === "approved"
          ? "Customer correction approved successfully."
          : "Customer correction rejected successfully."
      );

      await Promise.all([
        loadCorrectionRequests(),
        loadCustomers(true),
      ]);
    } catch (err) {
      setRequestError(
        err?.message ||
          `Unable to ${action} the correction request.`
      );
    } finally {
      setProcessingRequestId(null);
    }
  };

  // ==========================================================
  // CUSTOMER DETAILS MODAL
  // ==========================================================

  const detailRows = selectedCustomer
    ? [
        ["Contact Name", selectedCustomer.contact_name],
        ["Organization", selectedCustomer.organization],
        ["Customer Type", selectedCustomer.customer_type],
        ["Designation", selectedCustomer.designation],
        ["Registered Phone", selectedCustomer.phone],
        ["Alternate Phone", selectedCustomer.alternate_phone],
        ["Customer Email", selectedCustomer.email],
        ["Submitting User", selectedCustomer.user_full_name],
        ["User Account Email", selectedCustomer.user_email],
        ["Country", selectedCustomer.country],
        ["State", selectedCustomer.state],
        ["City", selectedCustomer.city],
        ["Locality", selectedCustomer.locality],
        ["Street Address", selectedCustomer.street_address],
        ["Postal Code", selectedCustomer.postal_code],
        ["Vegetables Required", selectedCustomer.vegetables],
        ["Expected Quantity", selectedCustomer.expected_quantity],
        [
          "Purchase Frequency",
          selectedCustomer.purchasing_frequency,
        ],
        [
          "Delivery Instructions",
          selectedCustomer.delivery_instructions,
        ],
        [
          "Additional Requirements",
          selectedCustomer.additional_notes,
        ],
        ["Submitted On", formatDate(selectedCustomer.created_at)],
      ].filter(([, value]) => {
        if (value === null || value === undefined) return false;

        const cleanedValue = String(value).trim();

        return cleanedValue !== "" && cleanedValue !== "—";
      })
    : [];

  // Latest status update supplies the timestamp shown in the modal.

  const latestStatusUpdate = getLatestStatusUpdate(
    customerActivity?.status_history
  );

  const displayedStatus =
    customerActivity?.status ??
    selectedCustomer?.status ??
    "not sent";

  const displayedStatusTimestamp = latestStatusUpdate?.changed_at
    ? formatDate(latestStatusUpdate.changed_at)
    : "No status updates recorded yet";

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <div className="admin-dashboard customer-directory">
      <main className="admin-main customer-directory-main">

        {/* TOP NAVIGATION */}

        <div className="customer-directory-topline">
          <div className="customer-breadcrumb">
            <button
              type="button"
              className="customer-back-button"
              onClick={() => navigate("/admin")}
            >
              ← Back to Admin Dashboard
            </button>

            <span className="breadcrumb-divider">/</span>

            <strong>Customer Information</strong>
          </div>

          <span className="customer-live-indicator">
            <span className="live-dot" />
            Customer directory
          </span>
        </div>

        {/* HERO SECTION */}

        <section className="customer-hero">
          <div className="customer-hero-content">
            <span className="customer-eyebrow">
              FRESHFLOW · ADMIN WORKSPACE
            </span>

            <h1>Customer Information</h1>

            <p>
              Get a clear view of your registered customers, their
              business details, contact information and correction requests.
            </p>
          </div>

          <div className="customer-hero-art" aria-hidden="true">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-leaf">✦</div>

            <div className="hero-art-card">
              <span className="hero-art-icon">♧</span>
              <span>
                Growing
                <br />
                Together
              </span>
            </div>

            <span className="hero-spark spark-one">✧</span>
            <span className="hero-spark spark-two">✦</span>
          </div>
        </section>

        {/* SUMMARY */}

        <section className="customer-summary-row">
          <div className="customer-summary-card">
            <div className="summary-icon">♙</div>

            <div>
              <span className="summary-label">
                Total registered customers
              </span>

              <strong className="summary-value">
                {loading ? "—" : customers.length}
              </strong>

              <span className="summary-caption">
                Customer submissions and profiles
              </span>
            </div>
          </div>

          <div className="customer-summary-note">
            <span className="summary-note-icon">✧</span>

            <div>
              <strong>Customer correction requests</strong>
              <p>
                Review customer information changes submitted by users.
              </p>
            </div>
          </div>
        </section>

        {/* CUSTOMER CORRECTION REQUESTS */}

        <section
          style={{
            marginBottom: "26px",
            padding: "26px",
            background: "#fff",
            border: "1px solid #e8e0f3",
            borderRadius: "20px",
            boxShadow: "0 12px 35px rgba(48, 27, 83, 0.06)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "20px",
            }}
          >
            <div>
              <span className="customer-section-label">
                ADMIN REVIEW
              </span>

              <h2 style={{ margin: "8px 0" }}>
                Customer Correction Requests
              </h2>

              <p style={{ margin: 0, color: "#829087" }}>
                Review changes requested by users before updating customer records.
              </p>
            </div>

            <span className="customer-record-count">
              {requestsLoading
                ? "Loading..."
                : `${requests.length} requests`}
            </span>
          </div>

          {/* STATUS FILTERS */}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "20px",
            }}
          >
            {["pending", "approved", "rejected"].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setRequestStatus(status)}
                style={{
                  border: "1px solid",
                  borderColor:
                    requestStatus === status ? "#7042b5" : "#e4d9f0",
                  background:
                    requestStatus === status ? "#7042b5" : "#f8f5fc",
                  color:
                    requestStatus === status ? "#fff" : "#57368d",
                  padding: "9px 17px",
                  borderRadius: "22px",
                  textTransform: "capitalize",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {status}
              </button>
            ))}
          </div>

          {requestError && (
            <div
              role="alert"
              style={{
                padding: "13px 16px",
                marginBottom: "16px",
                borderRadius: "10px",
                background: "#fff0f0",
                color: "#a12e2e",
                border: "1px solid #f1cccc",
              }}
            >
              {requestError}
            </div>
          )}

          {requestsLoading ? (
            <div className="customer-state">
              <div className="customer-spinner" />
              <strong>Loading correction requests</strong>
              <p>Please wait while requests are retrieved.</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="customer-empty-state">
              <span className="empty-state-icon">✓</span>
              <strong>
                No {requestStatus} correction requests
              </strong>
              <p>
                Customer correction requests with this status will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "18px" }}>
              {requests.map((request) => {
                const changes = getChangedFields(request);
                const isProcessing =
                  processingRequestId === request.id;

                return (
                  <article
                    key={request.id}
                    style={{
                      border: "1px solid #e8e1f0",
                      borderRadius: "15px",
                      overflow: "hidden",
                      background: "#fff",
                    }}
                  >
                    {/* REQUEST HEADER */}

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: "12px",
                        padding: "17px 19px",
                        background: "#faf8fd",
                        borderBottom: "1px solid #eee8f5",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            display: "block",
                            color: "#243d2d",
                            fontSize: "16px",
                          }}
                        >
                          {request.customer_name ||
                            request.original_details?.contact_name ||
                            "Customer"}
                        </strong>

                        <span
                          style={{
                            display: "block",
                            color: "#77867d",
                            marginTop: "5px",
                            fontSize: "13px",
                          }}
                        >
                          {request.organization ||
                            request.original_details?.organization ||
                            "Company not provided"}
                        </span>

                        <span
                          style={{
                            display: "block",
                            color: "#8a8293",
                            marginTop: "5px",
                            fontSize: "12px",
                          }}
                        >
                          Request #{request.id}
                          {request.submitter_name
                            ? ` · Submitted by ${request.submitter_name}`
                            : ""}
                          {request.submitter_email
                            ? ` (${request.submitter_email})`
                            : ""}
                        </span>
                      </div>

                      <span
                        style={{
                          display: "inline-block",
                          padding: "7px 13px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: 700,
                          textTransform: "capitalize",
                          background:
                            request.status === "approved"
                              ? "#e8f6ec"
                              : request.status === "rejected"
                                ? "#fff0f0"
                                : "#fff6df",
                          color:
                            request.status === "approved"
                              ? "#287344"
                              : request.status === "rejected"
                                ? "#a33a3a"
                                : "#966a14",
                        }}
                      >
                        {request.status}
                      </span>
                    </div>

                    <div style={{ padding: "19px" }}>
                      <div
                        style={{
                          color: "#89948d",
                          fontSize: "12px",
                          marginBottom: "14px",
                        }}
                      >
                        Submitted: {formatDate(request.created_at)}
                      </div>

                      <h3
                        style={{
                          fontSize: "14px",
                          color: "#3d285e",
                          margin: "0 0 12px",
                        }}
                      >
                        Requested Changes
                      </h3>

                      {changes.length === 0 ? (
                        <p style={{ color: "#87928a" }}>
                          No field differences were returned.
                        </p>
                      ) : (
                        <div
                          style={{
                            overflowX: "auto",
                            border: "1px solid #eee8f3",
                            borderRadius: "10px",
                          }}
                        >
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                              minWidth: "480px",
                            }}
                          >
                            <thead>
                              <tr style={{ background: "#f7f3fb" }}>
                                <th style={comparisonHeaderStyle}>
                                  Field
                                </th>

                                <th style={comparisonHeaderStyle}>
                                  Existing Information
                                </th>

                                <th style={comparisonHeaderStyle}>
                                  Proposed Information
                                </th>
                              </tr>
                            </thead>

                            <tbody>
                              {changes.map((change) => (
                                <tr key={change.key}>
                                  <td style={comparisonCellStyle}>
                                    <strong>{change.label}</strong>
                                  </td>

                                  <td
                                    style={{
                                      ...comparisonCellStyle,
                                      color: "#8b6262",
                                    }}
                                  >
                                    {change.original}
                                  </td>

                                  <td
                                    style={{
                                      ...comparisonCellStyle,
                                      color: "#286b42",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {change.proposed}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* CORRECTION REASON */}

                      <div
                        style={{
                          marginTop: "17px",
                          padding: "14px",
                          background: "#f8f6fc",
                          borderRadius: "10px",
                        }}
                      >
                        <strong
                          style={{
                            display: "block",
                            fontSize: "12px",
                            color: "#62418d",
                            marginBottom: "6px",
                          }}
                        >
                          USER'S CORRECTION REASON
                        </strong>

                        <p
                          style={{
                            margin: 0,
                            color: "#46574c",
                            lineHeight: 1.6,
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          {request.reason || "No reason provided."}
                        </p>
                      </div>

                      {/* PENDING REQUEST ACTIONS */}

                      {request.status === "pending" ? (
                        <div style={{ marginTop: "18px" }}>
                          <label
                            htmlFor={`admin-note-${request.id}`}
                            style={{
                              display: "block",
                              fontSize: "13px",
                              fontWeight: 700,
                              color: "#405447",
                              marginBottom: "7px",
                            }}
                          >
                            Admin Remarks (optional)
                          </label>

                          <textarea
                            id={`admin-note-${request.id}`}
                            value={adminNotes[request.id] || ""}
                            onChange={(event) =>
                              setAdminNotes((previous) => ({
                                ...previous,
                                [request.id]: event.target.value,
                              }))
                            }
                            rows={2}
                            placeholder="Enter remarks for the user..."
                            style={{
                              width: "100%",
                              boxSizing: "border-box",
                              padding: "11px 13px",
                              border: "1px solid #ded5e9",
                              borderRadius: "9px",
                              resize: "vertical",
                              font: "inherit",
                            }}
                          />

                          <div
                            style={{
                              display: "flex",
                              justifyContent: "flex-end",
                              flexWrap: "wrap",
                              gap: "10px",
                              marginTop: "13px",
                            }}
                          >
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() =>
                                handleCorrectionDecision(
                                  request.id,
                                  "rejected"
                                )
                              }
                              style={{
                                border: "1px solid #e5baba",
                                background: "#fff0f0",
                                color: "#a33636",
                                padding: "10px 18px",
                                borderRadius: "9px",
                                fontWeight: 700,
                                cursor: isProcessing
                                  ? "not-allowed"
                                  : "pointer",
                                opacity: isProcessing ? 0.6 : 1,
                              }}
                            >
                              {isProcessing ? "Processing..." : "Reject"}
                            </button>

                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() =>
                                handleCorrectionDecision(
                                  request.id,
                                  "approved"
                                )
                              }
                              style={{
                                border: "1px solid #b9d8c2",
                                background: "#eaf6ed",
                                color: "#24683d",
                                padding: "10px 18px",
                                borderRadius: "9px",
                                fontWeight: 700,
                                cursor: isProcessing
                                  ? "not-allowed"
                                  : "pointer",
                                opacity: isProcessing ? 0.6 : 1,
                              }}
                            >
                              {isProcessing ? "Processing..." : "Approve"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          style={{
                            marginTop: "17px",
                            padding: "13px",
                            borderRadius: "9px",
                            background: "#f5f7f5",
                          }}
                        >
                          <strong
                            style={{
                              display: "block",
                              color: "#526258",
                              fontSize: "12px",
                              marginBottom: "5px",
                            }}
                          >
                            ADMIN REMARKS
                          </strong>

                          <p style={{ margin: 0, color: "#526258" }}>
                            {request.admin_note || "No remarks provided."}
                          </p>

                          {request.reviewed_at && (
                            <small
                              style={{
                                display: "block",
                                marginTop: "8px",
                                color: "#89948d",
                              }}
                            >
                              Reviewed: {formatDate(request.reviewed_at)}
                            </small>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "17px",
            }}
          >
            <button
              type="button"
              className="customer-back-button"
              onClick={loadCorrectionRequests}
              disabled={requestsLoading}
            >
              {requestsLoading
                ? "Refreshing..."
                : "↻ Refresh Requests"}
            </button>
          </div>
        </section>

        {/* CUSTOMER DIRECTORY */}

        <section className="customer-directory-panel">
          <div className="customer-panel-heading">
            <div>
              <span className="customer-section-label">
                DIRECTORY
              </span>

              <h2>Registered Customers</h2>

              <p>
                Browse and search customer contact and business details.
              </p>
            </div>

            <span className="customer-record-count">
              {loading
                ? "Loading..."
                : `${filteredCustomers.length} records`}
            </span>
          </div>

          {/* SEARCH AND REFRESH */}

          <div className="customer-toolbar">
            <div className="customer-search-box">
              <span className="search-icon" aria-hidden="true">
                ⌕
              </span>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, company, mobile, email or location..."
                aria-label="Search customers"
              />

              {search && (
                <button
                  type="button"
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              className="customer-back-button"
              onClick={refreshAll}
              disabled={loading || refreshing}
              style={{
                cursor:
                  loading || refreshing ? "not-allowed" : "pointer",
                opacity: loading || refreshing ? 0.65 : 1,
                whiteSpace: "nowrap",
              }}
            >
              {refreshing ? "↻ Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {statusError && (
            <div
              role="alert"
              style={{
                margin: "12px 0",
                padding: "12px",
                borderRadius: "8px",
                background: "#fff0f0",
                color: "#a12e2e",
              }}
            >
              {statusError}
            </div>
          )}

          {/* LOADING / ERROR / TABLE */}

          {loading ? (
            <div className="customer-state">
              <div className="customer-spinner" />
              <strong>Loading customer directory</strong>
              <p>
                Please wait while customer information is retrieved.
              </p>
            </div>
          ) : error ? (
            <div className="customer-state customer-error">
              <span className="state-symbol">!</span>
              <strong>Unable to load customers</strong>
              <p>{error}</p>

              <button
                type="button"
                className="customer-back-button"
                onClick={() => loadCustomers(true)}
                disabled={refreshing}
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="customer-table-scroll">
              <table className="customer-directory-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Company / Shop</th>
                    <th>Mobile Number</th>
                    <th>Customer Email</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.map((customer) => {
                    const location =
                      getCustomerLocation(customer);

                    return (
                      <tr
                        key={`${customer.id}-${customer.created_at}`}
                      >
                        <td>
                          <div className="customer-identity">
                            <span className="customer-avatar">
                              {(customer.contact_name || "C")
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </span>

                            <span className="customer-name">
                              {customer.contact_name || "—"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="customer-company">
                            {customer.organization || "—"}
                          </span>
                        </td>

                        <td>
                          <span className="customer-contact">
                            {customer.phone ||
                              customer.alternate_phone ||
                              "—"}
                          </span>
                        </td>

                        <td>
                          <span className="customer-email">
                            {customer.email || "—"}
                          </span>
                        </td>

                        <td>
                          <span className="customer-location">
                            {location || "—"}
                          </span>
                        </td>

                        <td>
                          <select
                            aria-label={`Status for ${customer.contact_name || "customer"}`}
                            value={String(
                              customer.status || "not sent"
                            ).toLowerCase()}
                            disabled={
                              updatingStatusId === customer.id
                            }
                            onChange={(event) =>
                              handleStatusChange(
                                customer,
                                event.target.value
                              )
                            }
                            style={{
                              minWidth: "118px",
                              padding: "7px 9px",
                              border: "1px solid #b7d2c1",
                              borderRadius: "8px",
                              background: "#fff",
                              color: "#24583a",
                              fontWeight: 600,
                              cursor:
                                updatingStatusId === customer.id
                                  ? "wait"
                                  : "pointer",
                            }}
                          >
                            <option value="not sent">Not Sent</option>
                            <option value="sent">Sent</option>
                            <option value="delivered">Delivered</option>
                            <option value="on hold">On Hold</option>
                          </select>
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() => {
                              setActivityError("");
                              setCustomerActivity(null);
                              setSelectedCustomer(customer);
                            }}
                            style={{
                              border: "1px solid #b7d2c1",
                              background: "#edf6ef",
                              color: "#24583a",
                              borderRadius: "8px",
                              padding: "7px 12px",
                              cursor: "pointer",
                              fontWeight: 600,
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan="7">
                        <div className="customer-empty-state">
                          <span className="empty-state-icon">⌕</span>

                          <strong>
                            {search
                              ? "No matching customers"
                              : "No customer profiles yet"}
                          </strong>

                          <p>
                            {search
                              ? "Try another name, company, phone number, email, or location."
                              : "Customer submissions will appear here when users submit their information."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* FOOTER */}

          <div className="customer-panel-footer">
            <span>
              Showing {loading ? 0 : filteredCustomers.length} of{" "}
              {loading ? 0 : customers.length} customers
            </span>

            <span className="footer-status">
              <span className="footer-status-dot" />
              Directory overview
            </span>
          </div>
        </section>
      </main>

      {/* CUSTOMER DETAILS MODAL */}

      {selectedCustomer && (
        <div
          onClick={() => setSelectedCustomer(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(10, 25, 17, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-detail-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "760px",
              maxHeight: "85vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: "18px",
              padding: "28px",
              boxShadow: "0 20px 70px rgba(0,0,0,0.25)",
            }}
          >
            {/* MODAL HEADER */}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "16px",
                marginBottom: "22px",
              }}
            >
              <div>
                <span className="customer-section-label">
                  CUSTOMER PROFILE
                </span>

                <h2
                  id="customer-detail-title"
                  style={{ margin: "8px 0" }}
                >
                  {selectedCustomer.contact_name ||
                    "Customer Details"}
                </h2>

                <p style={{ margin: 0, color: "#64746a" }}>
                  {selectedCustomer.organization ||
                    "Organization not provided"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
                style={{
                  border: "none",
                  background: "#edf2ee",
                  borderRadius: "50%",
                  width: "36px",
                  height: "36px",
                  fontSize: "22px",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>

            {/* CUSTOMER DETAILS */}

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
              }}
            >
              {detailRows.map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    padding: "13px",
                    background: "#f5f8f5",
                    borderRadius: "10px",
                    border: "1px solid #e5ede6",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#718078",
                      textTransform: "uppercase",
                      marginBottom: "6px",
                    }}
                  >
                    {label}
                  </div>

                  <div
                    style={{
                      fontSize: "14px",
                      color: "#233b2d",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {formatValue(value)}
                  </div>
                </div>
              ))}
            </div>

            {/* CUSTOMER STATUS — CURRENT STATUS AND LAST UPDATED ONLY */}

            <section
              style={{
                marginTop: "26px",
                padding: "20px",
                border: "1px solid #dce9df",
                borderRadius: "13px",
                background: "#f8fbf8",
              }}
            >
              <div style={{ marginBottom: "16px" }}>
                <span className="customer-section-label">
                  STATUS TRACKING
                </span>

                <h3
                  style={{
                    margin: "6px 0",
                    color: "#243d2d",
                  }}
                >
                  Customer Status
                </h3>
              </div>

              {activityLoading ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    color: "#718078",
                    padding: "12px 0",
                  }}
                >
                  <div className="customer-spinner" />
                  Loading customer status...
                </div>
              ) : activityError ? (
                <div
                  role="alert"
                  style={{
                    padding: "12px",
                    borderRadius: "9px",
                    background: "#fff0f0",
                    color: "#a12e2e",
                  }}
                >
                  {activityError}

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        setActivityLoading(true);
                        setActivityError("");

                        const data = await getCustomerActivity(
                          selectedCustomer.id
                        );

                        setCustomerActivity(data);
                      } catch (err) {
                        setActivityError(
                          err?.message ||
                            "Unable to load customer status information."
                        );
                      } finally {
                        setActivityLoading(false);
                      }
                    }}
                    style={{
                      display: "block",
                      marginTop: "10px",
                      border: "1px solid #b7d2c1",
                      background: "#edf6ef",
                      color: "#24583a",
                      borderRadius: "7px",
                      padding: "7px 12px",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "14px",
                  }}
                >
                  {/* CURRENT STATUS */}

                  <div
                    style={{
                      padding: "16px",
                      background: "#eaf4ec",
                      borderRadius: "10px",
                      border: "1px solid #d6e8da",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        color: "#64786a",
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        marginBottom: "8px",
                      }}
                    >
                      Current Status
                    </span>

                    <strong
                      style={{
                        color: "#24583a",
                        fontSize: "18px",
                      }}
                    >
                      {formatStatus(displayedStatus)}
                    </strong>
                  </div>

                  {/* LAST UPDATED TIMESTAMP */}

                  <div
                    style={{
                      padding: "16px",
                      background: "#fff",
                      borderRadius: "10px",
                      border: "1px solid #e3ebe4",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        color: "#718078",
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        marginBottom: "8px",
                      }}
                    >
                      Last Updated
                    </span>

                    <strong
                      style={{
                        color: "#405447",
                        fontSize: "14px",
                        lineHeight: 1.5,
                      }}
                    >
                      {displayedStatusTimestamp}
                    </strong>
                  </div>
                </div>
              )}
            </section>

            {/* ADDITIONAL WAREHOUSE LOCATIONS */}

            <section
              style={{
                marginTop: "26px",
                padding: "20px",
                border: "1px solid #dce9df",
                borderRadius: "13px",
                background: "#f8fbf8",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginBottom: "15px",
                }}
              >
                <div>
                  <span className="customer-section-label">
                    CUSTOMER LOCATIONS
                  </span>

                  <h3
                    style={{
                      margin: "6px 0 0",
                      color: "#243d2d",
                    }}
                  >
                    Additional Locations
                  </h3>
                </div>

                {isRealCustomerSubmission(selectedCustomer) && (
                  <span
                    style={{
                      padding: "6px 11px",
                      borderRadius: "20px",
                      background: "#e7f3e9",
                      color: "#28623d",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    {customerWarehouses.length} locations
                  </span>
                )}
              </div>

              {!isRealCustomerSubmission(selectedCustomer) ? (
                <p style={{ color: "#718078", margin: 0 }}>
                  Additional warehouse locations are not linked to
                  this customer profile record.
                </p>
              ) : warehousesLoading ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    color: "#65776b",
                  }}
                >
                  <div className="customer-spinner" />
                  Loading additional locations...
                </div>
              ) : warehousesError ? (
                <div
                  role="alert"
                  style={{
                    padding: "12px",
                    borderRadius: "9px",
                    background: "#fff0f0",
                    color: "#a12e2e",
                  }}
                >
                  {warehousesError}
                </div>
              ) : customerWarehouses.length === 0 ? (
                <div
                  style={{
                    padding: "15px",
                    background: "#fff",
                    border: "1px dashed #cbd9ce",
                    borderRadius: "9px",
                    color: "#718078",
                  }}
                >
                  No additional warehouse locations have been added
                  for this customer.
                </div>
              ) : (
                <div style={{ display: "grid", gap: "11px" }}>
                  {customerWarehouses.map((warehouse, index) => (
                    <div
                      key={warehouse.id ?? index}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "13px",
                        padding: "14px",
                        border: "1px solid #e3ebe4",
                        borderRadius: "10px",
                        background: "#fff",
                      }}
                    >
                      <span
                        style={{
                          display: "grid",
                          placeItems: "center",
                          width: "34px",
                          height: "34px",
                          flexShrink: 0,
                          borderRadius: "9px",
                          background: "#eaf4ec",
                          color: "#28623d",
                          fontSize: "17px",
                        }}
                      >
                        ⌖
                      </span>

                      <div>
                        <strong
                          style={{
                            display: "block",
                            color: "#263d2e",
                            marginBottom: "5px",
                          }}
                        >
                          {warehouse.name || "Unnamed location"}
                        </strong>

                        <span
                          style={{
                            color: "#718078",
                            fontSize: "13px",
                            lineHeight: 1.5,
                          }}
                        >
                          {warehouse.location || "Address not provided"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* DOWNLOAD ERROR */}

            {downloadError && (
              <div
                role="alert"
                style={{
                  marginTop: "16px",
                  padding: "12px 14px",
                  borderRadius: "9px",
                  background: "#fff0f0",
                  border: "1px solid #f1cccc",
                  color: "#a12e2e",
                }}
              >
                {downloadError}
              </div>
            )}

            {/* MODAL ACTIONS */}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "24px",
              }}
            >
              <div>
                <button
                  type="button"
                  disabled={
                    downloadingCustomerId === selectedCustomer.id
                  }
                  onClick={() =>
                    handleDownloadExcel(selectedCustomer)
                  }
                  style={{
                    border: "1px solid #b7d2c1",
                    background: "#edf6ef",
                    color: "#24583a",
                    borderRadius: "9px",
                    padding: "11px 16px",
                    cursor:
                      downloadingCustomerId === selectedCustomer.id
                        ? "not-allowed"
                        : "pointer",
                    fontWeight: 700,
                    opacity:
                      downloadingCustomerId === selectedCustomer.id
                        ? 0.6
                        : 1,
                  }}
                >
                  {downloadingCustomerId === selectedCustomer.id
                    ? "Preparing Excel..."
                    : "↓ Download Excel"}
                </button>
              </div>

              <button
                type="button"
                className="customer-back-button"
                onClick={() => setSelectedCustomer(null)}
              >
                Close Details
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

// ============================================================
// CORRECTION COMPARISON TABLE STYLES
// ============================================================

const comparisonHeaderStyle = {
  textAlign: "left",
  padding: "12px",
  color: "#56377e",
  fontSize: "12px",
  borderBottom: "1px solid #e9e1f0",
};

const comparisonCellStyle = {
  padding: "12px",
  fontSize: "13px",
  color: "#4e5e53",
  borderBottom: "1px solid #eee9f2",
  verticalAlign: "top",
  overflowWrap: "anywhere",
};
