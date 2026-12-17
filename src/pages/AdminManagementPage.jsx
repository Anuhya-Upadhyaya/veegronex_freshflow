
import { useCallback, useEffect, useState } from "react";
import {
  getAdministrators,
  createAdministrator,
  deleteAdministrator,
} from "../services/api";

const initialForm = {
  full_name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  confirm_password: "",
};

const styles = `
  .admin-management-page {
    min-height: 100%;
    padding: 35px;
    background: #f4f7f3;
    color: #173d2b;
    box-sizing: border-box;
    font-family: Arial, sans-serif;
  }

  .admin-management-page * {
    box-sizing: border-box;
  }

  .admin-management-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
    margin-bottom: 28px;
  }

  .admin-management-header h1 {
    margin: 0;
    font-size: 27px;
    font-weight: 750;
  }

  .admin-management-header p {
    margin: 8px 0 0;
    color: #718075;
    font-size: 14px;
  }

  .admin-management-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .admin-management-button {
    padding: 11px 17px;
    border: none;
    border-radius: 9px;
    background: #173d2b;
    color: white;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: 0.2s ease;
  }

  .admin-management-button:hover {
    background: #245c3e;
    transform: translateY(-1px);
  }

  .admin-management-button.secondary {
    border: 1px solid #d8e2d8;
    background: white;
    color: #173d2b;
  }

  .admin-management-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }

  .admin-management-button.delete {
    background: #c0392b;
    padding: 8px 13px;
  }

  .admin-management-button.delete:hover {
    background: #a93226;
  }

  .admin-management-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 18px;
    margin-bottom: 25px;
  }

  .admin-management-stat {
    padding: 23px;
    border: 1px solid #e4ebe2;
    border-radius: 14px;
    background: white;
    box-shadow: 0 4px 15px #173d2b08;
  }

  .admin-management-stat span {
    display: block;
    color: #78877b;
    font-size: 12px;
    font-weight: 600;
  }

  .admin-management-stat strong {
    display: block;
    margin-top: 10px;
    font-size: 29px;
    color: #173d2b;
  }

  .admin-management-card {
    padding: 25px;
    border: 1px solid #e4ebe2;
    border-radius: 14px;
    background: white;
    box-shadow: 0 4px 15px #173d2b08;
    margin-bottom: 22px;
  }

  .admin-management-card h2 {
    margin: 0 0 8px;
    font-size: 19px;
  }

  .admin-management-card-description {
    margin: 0 0 22px;
    color: #7b887e;
    font-size: 13px;
  }

  .admin-management-form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 17px;
  }

  .admin-management-field {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
  }

  .admin-management-field label {
    color: #344b3a;
    font-size: 12px;
    font-weight: 700;
  }

  .admin-management-field input:not([type="checkbox"]) {
    width: 100%;
    min-height: 42px;
    padding: 12px 13px;
    border: 1px solid #dce5dc;
    border-radius: 8px;
    outline: none;
    font-size: 13px;
    background: #fbfdfb;
  }

  .admin-management-field input:focus {
    border-color: #347b4b;
    box-shadow: 0 0 0 3px #347b4b15;
  }

  .admin-management-form-actions {
    display: flex;
    gap: 10px;
    margin-top: 22px;
    flex-wrap: wrap;
  }

  .admin-management-message {
    padding: 13px 16px;
    border-radius: 9px;
    margin-bottom: 20px;
    font-size: 13px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .admin-management-error {
    background: #fff0ef;
    border: 1px solid #f1ceca;
    color: #a52d25;
  }

  .admin-management-success {
    background: #edf8ef;
    border: 1px solid #cce6d0;
    color: #246b36;
  }

  .admin-management-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .admin-management-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 800px;
  }

  .admin-management-table th {
    padding: 14px 12px;
    text-align: left;
    background: #f5f8f4;
    color: #718075;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    white-space: nowrap;
  }

  .admin-management-table td {
    padding: 16px 12px;
    border-bottom: 1px solid #edf1ec;
    color: #344b3a;
    font-size: 13px;
  }

  .admin-management-table tr:last-child td {
    border-bottom: none;
  }

  .admin-management-name {
    font-weight: 700;
    color: #173d2b;
  }

  .admin-management-status {
    display: inline-block;
    padding: 5px 9px;
    border-radius: 20px;
    background: #e9f5eb;
    color: #28723b;
    font-size: 11px;
    font-weight: 700;
    text-transform: capitalize;
  }

  .admin-management-status.inactive {
    background: #fff1e8;
    color: #a45a26;
  }

  .admin-management-empty,
  .admin-management-loading {
    padding: 35px 15px;
    text-align: center;
    color: #87948a;
    font-size: 13px;
  }

  .admin-management-password-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    color: #526457;
    font-size: 12px;
    cursor: pointer;
  }

  .admin-management-password-toggle input {
    accent-color: #245638;
  }

  @media (max-width: 760px) {
    .admin-management-page {
      padding: 22px 15px;
    }

    .admin-management-form {
      grid-template-columns: 1fr;
    }

    .admin-management-header h1 {
      font-size: 22px;
    }
  }

  @media (max-width: 520px) {
    .admin-management-page {
      padding: 20px 12px;
    }

    .admin-management-card {
      padding: 17px;
    }
  }
`;

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminManagementPage() {
  const [administrators, setAdministrators] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAdministrators = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdministrators();

      setAdministrators(
        Array.isArray(data) ? data : []
      );
    } catch (err) {
      setError(
        err?.message || "Unable to load administrator accounts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdministrators();
  }, [loadAdministrators]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateAdministrator = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const fullName = form.full_name.trim();
    const username = form.username.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName || !username || !email || !phone) {
      setError("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (
      form.password.length < 12 ||
      form.password.length > 128
    ) {
      setError(
        "Password must contain between 12 and 128 characters."
      );
      return;
    }

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await createAdministrator({
        full_name: fullName,
        username,
        email,
        phone,
        password: form.password,
        confirm_password: form.confirm_password,
      });

      setForm(initialForm);
      setShowForm(false);
      setShowPassword(false);

      setSuccess(
        "Administrator account created successfully."
      );

      await loadAdministrators();
    } catch (err) {
      setError(
        err?.message || "Unable to create administrator account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete an administrator account
  const handleDeleteAdministrator = async (admin) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete administrator "${admin.full_name || admin.username}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(admin.id);

    try {
      await deleteAdministrator(admin.id);

      setSuccess("Administrator deleted successfully.");

      await loadAdministrators();
    } catch (err) {
      setError(
        err?.message || "Unable to delete administrator."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const approvedCount = administrators.filter(
    (admin) =>
      String(admin.status || "").toLowerCase() === "approved"
  ).length;

  const verifiedCount = administrators.filter(
    (admin) => Boolean(admin.email_verified)
  ).length;

  return (
    <>
      <style>{styles}</style>

      <main className="admin-management-page">
        <header className="admin-management-header">
          <div>
            <h1>Administrator Management</h1>
            <p>
              Manage administrator accounts and access to FreshFlow.
            </p>
          </div>

          <div className="admin-management-actions">
            <button
              type="button"
              className="admin-management-button secondary"
              onClick={loadAdministrators}
              disabled={loading || deletingId !== null}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>

            <button
              type="button"
              className="admin-management-button"
              onClick={() => {
                setError("");
                setSuccess("");
                setShowForm((previous) => !previous);
              }}
            >
              {showForm ? "Close Form" : "+ Add Administrator"}
            </button>
          </div>
        </header>

        {error && (
          <div
            className="admin-management-message admin-management-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="admin-management-message admin-management-success"
            role="status"
          >
            {success}
          </div>
        )}

        <section className="admin-management-stats">
          <div className="admin-management-stat">
            <span>Total Administrators</span>
            <strong>{administrators.length}</strong>
          </div>

          <div className="admin-management-stat">
            <span>Approved Administrators</span>
            <strong>{approvedCount}</strong>
          </div>

          <div className="admin-management-stat">
            <span>Verified Email Accounts</span>
            <strong>{verifiedCount}</strong>
          </div>
        </section>

        {showForm && (
          <section className="admin-management-card">
            <h2>Create Administrator Account</h2>

            <p className="admin-management-card-description">
              Enter the details to create a new approved administrator.
            </p>

            <form onSubmit={handleCreateAdministrator}>
              <div className="admin-management-form">
                <div className="admin-management-field">
                  <label htmlFor="admin-full-name">
                    Full Name *
                  </label>
                  <input
                    id="admin-full-name"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    autoComplete="name"
                    maxLength={120}
                    required
                  />
                </div>

                <div className="admin-management-field">
                  <label htmlFor="admin-username">
                    Username *
                  </label>
                  <input
                    id="admin-username"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="Enter username"
                    autoComplete="username"
                    maxLength={50}
                    required
                  />
                </div>

                <div className="admin-management-field">
                  <label htmlFor="admin-email">
                    Email Address *
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    autoComplete="email"
                    maxLength={254}
                    required
                  />
                </div>

                <div className="admin-management-field">
                  <label htmlFor="admin-phone">
                    Phone Number *
                  </label>
                  <input
                    id="admin-phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit phone number"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                  />
                </div>

                <div className="admin-management-field">
                  <label htmlFor="admin-password">
                    Password *
                  </label>
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 12 characters"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </div>

                <div className="admin-management-field">
                  <label htmlFor="admin-confirm-password">
                    Confirm Password *
                  </label>
                  <input
                    id="admin-confirm-password"
                    type={showPassword ? "text" : "password"}
                    name="confirm_password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </div>
              </div>

              <label className="admin-management-password-toggle">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(event) =>
                    setShowPassword(event.target.checked)
                  }
                />
                Show password
              </label>

              <div className="admin-management-form-actions">
                <button
                  type="submit"
                  className="admin-management-button"
                  disabled={submitting}
                >
                  {submitting
                    ? "Creating..."
                    : "Create Administrator"}
                </button>

                <button
                  type="button"
                  className="admin-management-button secondary"
                  onClick={() => {
                    setShowForm(false);
                    setForm(initialForm);
                    setShowPassword(false);
                    setError("");
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="admin-management-card">
          <h2>Administrator Accounts</h2>

          <p className="admin-management-card-description">
            All registered administrator accounts are displayed below.
          </p>

          {loading ? (
            <div className="admin-management-loading">
              Loading administrator accounts...
            </div>
          ) : administrators.length === 0 ? (
            <div className="admin-management-empty">
              No administrator accounts were found.
            </div>
          ) : (
            <div className="admin-management-table-wrap">
              <table className="admin-management-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Email Verified</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {administrators.map((admin) => {
                    const status = String(
                      admin.status || "unknown"
                    ).toLowerCase();

                    return (
                      <tr key={admin.id}>
                        <td>{admin.id}</td>

                        <td className="admin-management-name">
                          {admin.full_name || "—"}
                        </td>

                        <td>{admin.username || "—"}</td>

                        <td>{admin.email || "—"}</td>

                        <td>{admin.phone || "—"}</td>

                        <td>
                          <span
                            className={`admin-management-status ${
                              status !== "approved" ? "inactive" : ""
                            }`}
                          >
                            {status}
                          </span>
                        </td>

                        <td>
                          {admin.email_verified ? "Yes" : "No"}
                        </td>

                        <td>{formatDate(admin.created_at)}</td>

                        <td>
                          <button
                            type="button"
                            className="admin-management-button delete"
                            onClick={() =>
                              handleDeleteAdministrator(admin)
                            }
                            disabled={
                              deletingId !== null ||
                              submitting ||
                              loading
                            }
                          >
                            {deletingId === admin.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
