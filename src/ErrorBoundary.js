// src/ErrorBoundary.js
import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error: error || "Bilinmeyen hata" };
  }

  componentDidCatch(error, info) {
    // Konsola detaylı yaz
    // (İstersen burada Sentry/Log endpoint’ine de gönderebilirsin)
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          maxWidth: 600, margin: "40px auto", padding: 24,
          background: "var(--card-bg)", border: "1px solid var(--border-color)",
          borderRadius: 10, boxShadow: "var(--box-shadow)"
        }}>
          <h3 style={{ marginTop: 0, color: "var(--primary-color)" }}>Beklenmeyen bir hata oluştu</h3>
          <p style={{ whiteSpace: "pre-wrap", color: "var(--text-color)" }}>
            {String(this.state.error)}
          </p>
          <button
            className="auth-button"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Yeniden dene
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
