import React from "react";
import { Link } from "react-router-dom";
import "./Landing.css"; // varsa; yoksa eklemene gerek yok

export default function Landing() {
  return (
    <div className="container">
      <div className="request-card" style={{ marginTop: 24 }}>
        <div className="request-card-header">
          <h3 className="agent-name" style={{ margin: 0 }}>
            Talepify — Emlak İşlerinizi Hızlandırın
          </h3>
        </div>
        <div className="request-details-grid">
          <div className="request-detail-item">
            <strong>Portföy Yönetimi</strong>
            <span>Portföylerinizi ekleyin, yönetin, paylaşın.</span>
          </div>
          <div className="request-detail-item">
            <strong>Talep Havuzu</strong>
            <span>Şehrinizdeki talepleri görün, eşleştirin.</span>
          </div>
          <div className="request-detail-item">
            <strong>3 Gün Ücretsiz Deneyin</strong>
            <span>Hemen üye olun, denemeyi başlatın.</span>
          </div>
        </div>
        <div className="matching-section" style={{ borderTop: "1px dashed var(--border-color)" }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/admin/login" className="view-matches-btn">Giriş Yap</Link>
            <Link to="/kayit-ol" className="view-matches-btn" style={{ background: "var(--primary-hover-color)" }}>
              Kayıt Ol (3 Gün Ücretsiz)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
