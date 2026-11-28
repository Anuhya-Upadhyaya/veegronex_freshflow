
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../App.css";
import { registerUser } from "../services/api";

const initialForm = {
  full_name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  confirm_password: "",
};

function Register() {
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const navigate = useNavigate();
  const registrationRole = "user";

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setErrorMessage("");
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    if (loading) return;

    setErrorMessage("");
    setSuccessMessage("");

    const payload = {
      full_name: formData.full_name.trim(),
      username: formData.username.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      password: formData.password,
      confirm_password: formData.confirm_password,
      role: registrationRole,
    };

    if (
      !payload.full_name ||
      !payload.username ||
      !payload.email ||
      !payload.phone ||
      !payload.password ||
      !payload.confirm_password
    ) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    if (payload.full_name.length < 2) {
      setErrorMessage("Full name must contain at least 2 characters.");
      return;
    }

    if (payload.username.length < 3) {
      setErrorMessage("Username must contain at least 3 characters.");
      return;
    }

    if (payload.password.length < 8) {
      setErrorMessage("Password must contain at least 8 characters.");
      return;
    }

    if (payload.password !== payload.confirm_password) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await registerUser(payload);

      setSuccessMessage(
        response?.message ||
          "Your account has been created successfully. It is awaiting administrator approval."
      );

      setFormData({ ...initialForm });
    } catch (error) {
      console.error("Registration error:", error);

      setErrorMessage(
        error?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <div className="register-brand">
          <div className="register-logo">VG</div>

          <div>
            <h1>Veegronex FreshFlow</h1>
            <p>Vegetable Price Management Portal</p>
          </div>
        </div>

        <div className="register-heading">
        <span className="register-eyebrow">
          JOIN FRESHFLOW
        </span>

        <h2>Create your account</h2>

        <p>
          Register to access the Veegronex FreshFlow User Portal.
        </p>
      </div>

        {errorMessage && (
          <div className="register-error" role="alert">
            <span>!</span>
            <p>{errorMessage}</p>
          </div>
        )}

        {successMessage ? (
          <div className="register-success" role="status">
            <span>✓</span>

            <div>
              <strong>Registration submitted!</strong>

              <p>{successMessage}</p>

              <p>
                Your account will be accessible after administrator approval.
              </p>

              <button
                type="button"
                className="register-return-button"
                onClick={() =>
                  navigate(`/login?role=${registrationRole}`)
                }
              >
                Return to Login
              </button>
            </div>
          </div>
        ) : (
          <form
            className="register-form"
            onSubmit={handleRegister}
            autoComplete="on"
          >
            <div className="register-field">
              <label htmlFor="full_name">Full Name *</label>

              <input
                id="full_name"
                name="full_name"
                type="text"
                value={formData.full_name}
                onChange={(e) =>
                  updateField("full_name", e.target.value)
                }
                placeholder="Enter your full name"
                autoComplete="name"
                minLength={2}
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="username">Username *</label>

              <input
                id="username"
                name="username"
                type="text"
                value={formData.username}
                onChange={(e) =>
                  updateField("username", e.target.value)
                }
                placeholder="Choose a username"
                autoComplete="username"
                minLength={3}
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="email">Email Address *</label>

              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  updateField("email", e.target.value)
                }
                placeholder="Enter your email address"
                autoComplete="email"
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="phone">Mobile Number *</label>

              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  updateField("phone", e.target.value)
                }
                placeholder="Enter your mobile number"
                autoComplete="tel"
                minLength={7}
                maxLength={20}
                required
                disabled={loading}
              />
            </div>

            <div className="register-field">
              <label htmlFor="password">Password *</label>

              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={(e) =>
                  updateField("password", e.target.value)
                }
                placeholder="Create a password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={loading}
              />

              <small>Use at least 8 characters.</small>
            </div>

            <div className="register-field">
              <label htmlFor="confirm_password">
                Confirm Password *
              </label>

              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                value={formData.confirm_password}
                onChange={(e) =>
                  updateField("confirm_password", e.target.value)
                }
                placeholder="Re-enter your password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Creating your account..." : "Create Account"}
            </button>
          </form>
        )}

        <div className="register-footer">
          <p>
            Already have an account?{" "}
            <Link to={`/login?role=${registrationRole}`}>
              Sign in here
            </Link>
          </p>
        </div>

        <div className="register-security">
          <span>🔒</span> Secure account registration
        </div>

      </div>
    </div>
  );
}

export default Register;
