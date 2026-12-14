import { useState } from "react";
import { login } from "./api.js";
import Icon from "./Icon.jsx";

export default function Login({ onLogin, sessionMessage }) {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!id || !name.trim()) {
      setError("Please enter the instructor ID and name.");
      return;
    }
    setLoading(true);
    try {
      onLogin(await login(id, name));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const bannerError = error || sessionMessage;

  return (
    <div className="login-page">
      <aside className="login-brand" aria-hidden="true">
        <div className="login-pattern" />
        <div className="login-brand-content">
          <div className="brand-mark">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="rgba(255,255,255,0.16)" />
              <path
                d="M10 13.5L18 9L26 13.5L18 18L10 13.5Z"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 15.5V22.5C12.5 24.5 15 26 18 26C21 26 23.5 24.5 23.5 22.5V15.5"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="brand-badge">Information Technology Institute</span>
          </div>
          <h1 className="brand-title">ITI Examination System</h1>
          <p className="brand-subtitle">
            Manage course question banks, randomized exams, and student performance in one workspace.
          </p>
        </div>
      </aside>

      <main className="login-main">
        <form className="card login-card" onSubmit={submit} autoComplete="off">
          <div className="login-card-header">
            <h2 className="login-title">Instructor Login</h2>
            <p className="muted">Sign in with your instructor ID and full name.</p>
          </div>

          {bannerError && (
            <div className="alert alert-error" role="alert">
              <Icon name="warning" size={18} />
              <span>{bannerError}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="login-id">Instructor ID</label>
            <input
              id="login-id"
              className="input"
              type="number"
              min="1"
              placeholder="Enter your instructor ID"
              value={id}
              onChange={(e) => setId(e.target.value)}
              disabled={loading}
              autoComplete="off"
            />
          </div>

          <div className="field">
            <label htmlFor="login-name">Instructor Name</label>
            <input
              id="login-name"
              className="input"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              autoComplete="off"
            />
          </div>

          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </main>
    </div>
  );
}
