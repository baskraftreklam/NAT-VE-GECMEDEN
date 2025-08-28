import React from "react";
import { Link } from "react-router-dom";

export default function TrialExpired() {
  return (
    <div className="container">
      <div className="request-card" style={{ marginTop: 24 }}>
        <div className="request-card-header">
          <h3 className="agent-name" style={{ margin: 0 }}>Deneme Süreniz Sona Erdi</h3>
        </div>

        <div className="request-details-grid">
          <div className="request-detail-item">
            <strong>Devam Etmek İçin</strong>
            <span>Bir paket seçip aboneliğinizi başlatmanız gerekiyor.</span>
          </div>
        </div>

        <div className="matching-section" style={{ borderTop: "1px dashed var(--border-color)" }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/paketler" className="view-matches-btn">Paketleri Gör</Link>
            <Link to="/profil/abonelik" className="view-matches-btn" style={{ background: "var(--primary-hover-color)" }}>
              Aboneliğim
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
