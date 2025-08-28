// src/index.js
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./ErrorBoundary";
import "./setupErrorLogging"; // global error logger

// NOT: StrictMode dev ortamında useEffect'i iki kez çalıştırır.
// Eğer reCAPTCHA/timeout karmaşası yaşıyorsan aşağıdaki StrictMode'u yorum satırı yapabilirsin.

ReactDOM.createRoot(document.getElementById("root")).render(
  // <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  // </React.StrictMode>
);
