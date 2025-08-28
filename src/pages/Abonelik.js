// src/pages/Abonelik.jsx
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import moment from 'moment';
import 'moment/locale/tr';
import { FaCheckCircle, FaTimesCircle, FaCrown } from 'react-icons/fa';
import './Abonelik.css';

moment.locale('tr');

/* === Modal CSS’ini tek sefer enjekte et (LoginPage’deki görünüme eş) === */
function useInjectSuccessModalStyles() {
  useEffect(() => {
    const id = 'success-modal-inline-styles';
    if (document.getElementById(id)) return; // zaten eklendiyse tekrar ekleme

    const css = `
    .modal-backdrop {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex; align-items: center; justify-content: center;
      z-index: 9999;
      animation: modalFadeIn 0.15s ease-out;
    }
    .modal-card {
      width: min(420px, 90vw);
      border-radius: 14px;
      padding: 28px 26px 24px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0,0,0,0.35);
      transform: translateY(6px);
      animation: modalPop 0.18s ease-out forwards;
    }
    .modal-dark {
      background: #1f2937; /* slate-800 */
      color: #fff;
      border: 1px solid rgba(255,255,255,0.12);
    }
    .modal-title {
      margin: 10px 0 4px;
      font-size: 1.25rem;
      font-weight: 700;
    }
    .modal-msg {
      margin: 0;
      color: rgba(255,255,255,0.85);
      font-size: 0.95rem;
    }

    /* Checkmark (LoginPage’dekiyle aynı) */
    .checkmark {
      width: 80px; height: 80px; border-radius: 50%;
      display: inline-block; position: relative; margin-bottom: 10px;
    }
    .checkmark_circle {
      width: 80px; height: 80px; border-radius: 50%;
      position: absolute; top: 0; left: 0;
      box-sizing: content-box;
      border: 4px solid #10b981; /* emerald */
      opacity: 0; transform: scale(0.85);
      animation: cmCircle 380ms ease-out forwards;
    }
    .checkmark_stem {
      position: absolute; width: 4px; height: 24px;
      background-color: #10b981; left: 34px; top: 22px;
      transform: rotate(45deg) scaleY(0);
      transform-origin: top;
      border-radius: 2px;
      animation: cmStem 220ms 200ms ease-out forwards;
    }
    .checkmark_kick {
      position: absolute; width: 4px; height: 12px;
      background-color: #10b981; left: 46px; top: 36px;
      transform: rotate(-45deg) scaleY(0);
      transform-origin: top;
      border-radius: 2px;
      animation: cmKick 220ms 280ms ease-out forwards;
    }

    @keyframes cmCircle { to { opacity: 1; transform: scale(1); } }
    @keyframes cmStem   { to { transform: rotate(45deg) scaleY(1); } }
    @keyframes cmKick   { to { transform: rotate(-45deg) scaleY(1); } }
    @keyframes modalFadeIn { from { opacity: 0 } to { opacity: 1 } }
    @keyframes modalPop { to { transform: translateY(0) } }
    `;

    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    document.head.appendChild(style);
  }, []);
}

/* === LoginPage’dekiyle birebir merkez modal === */
function SuccessModal({ open, title = "Başarılı!", message = "", onClose }) {
  useInjectSuccessModalStyles();
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-dark" onClick={(e) => e.stopPropagation()}>
        <div className="checkmark">
          <div className="checkmark_circle"></div>
          <div className="checkmark_stem"></div>
          <div className="checkmark_kick"></div>
        </div>
        <h3 className="modal-title">{title}</h3>
        {message && <p className="modal-msg">{message}</p>}
      </div>
    </div>
  );
}

function Abonelik() {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Başarı popup state
  const [successOpen, setSuccessOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Ödeme/uzatma dönüşünde popup’ı tetikle
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hasSuccess = params.has('success');
    const ok = params.get('ok');
    const st = location.state && (location.state.success || location.state.ok);

    const truthy = (v) =>
      v != null &&
      String(v).toLowerCase() !== '0' &&
      String(v).toLowerCase() !== 'false' &&
      String(v).trim() !== '';

    if (hasSuccess || truthy(ok) || !!st) {
      setSuccessMsg('Abonelik başarıyla uzatıldı!');
      setSuccessOpen(true);

      // URL’i temizle ki F5’te tekrar çıkmasın
      const clean = new URLSearchParams(location.search);
      clean.delete('success'); clean.delete('ok');
      navigate({ pathname: location.pathname, search: clean.toString() }, { replace: true, state: {} });

      const t = setTimeout(() => setSuccessOpen(false), 1300);
      return () => clearTimeout(t);
    }
  }, [location.pathname, location.search, location.state, navigate]);

  const sub = currentUser?.subscription || null;
  const role = String(currentUser?.role || '').toLowerCase();

  if (!currentUser) {
    return (
      <div className="subscription-container">
        <SuccessModal
          open={successOpen}
          title="Başarılı!"
          message={successMsg}
          onClose={() => setSuccessOpen(false)}
        />
        <h1>Abonelik Bilgileri</h1>
        <p>Giriş yapmanız gerekiyor.</p>
        <Link to="/admin/login" className="action-button upgrade">Giriş Yap</Link>
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="subscription-container">
        <SuccessModal
          open={successOpen}
          title="Başarılı!"
          message={successMsg}
          onClose={() => setSuccessOpen(false)}
        />
        {role === 'superadmin' && (
          <div className="admin-badge">
            <FaCrown /> Süper Admin Hesabı
          </div>
        )}
        <h1>Abonelik Bilgileri</h1>
        <div className="subscription-card">
          <div className="status-icon expired">
            <FaTimesCircle />
          </div>
          <h2 className="plan-name">Abonelik Bulunamadı</h2>
          <p className="status-text expired">Durum: Pasif</p>
          <p className="end-date">Abonelik planı tanımlı değil.</p>
          <div className="subscription-actions">
            <Link to="/paketler" className="action-button upgrade">
              Paketleri İncele / Başlat
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { plan, status, endDate } = sub;
  const isActive = status === 'active';
  const daysRemaining = endDate ? moment(endDate).diff(moment(), 'days') : null;

  return (
    <div className="subscription-container">
      <SuccessModal
        open={successOpen}
        title="Başarılı!"
        message={successMsg}
        onClose={() => setSuccessOpen(false)}
      />

      {role === 'superadmin' && (
        <div className="admin-badge">
          <FaCrown /> Süper Admin Hesabı
        </div>
      )}
      <h1>Abonelik Durumum</h1>
      <div className="subscription-card">
        <div className={`status-icon ${isActive ? 'active' : 'expired'}`}>
          {isActive ? <FaCheckCircle /> : <FaTimesCircle />}
        </div>
        <h2 className="plan-name">{plan}</h2>
        <p className={`status-text ${isActive ? 'active' : 'expired'}`}>
          Durum: {isActive ? 'Aktif' : 'Süresi Dolmuş'}
        </p>

        {endDate ? (
          isActive ? (
            <p className="end-date">
              Aboneliğinizin sona ermesine <strong>{daysRemaining}</strong> gün kaldı.
              <br />
              Son geçerlilik tarihi: {moment(endDate).format('LL')}
            </p>
          ) : (
            <p className="end-date">
              Aboneliğiniz {moment(endDate).format('LL')} tarihinde sona erdi.
            </p>
          )
        ) : (
          <p className="end-date">Bitiş tarihi bulunamadı.</p>
        )}

        <div className="subscription-actions">
          <Link to="/paketler" className="action-button upgrade">
            Paketleri İncele / Yükselt
          </Link>
          {isActive && (
            <Link to="/odeme/Aylık" className="action-button cancel">
              Aboneliği Uzat
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default Abonelik;
