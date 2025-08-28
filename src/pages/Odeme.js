// src/pages/Odeme.jsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Odeme.css';
import './KayitOl.css'; // modal-backdrop, modal-card, checkmark vb. için
import moment from 'moment';

/* LoginPage’dekiyle aynı koyu temalı merkez başarı modalı */
function SuccessModal({ open, title = "İşlem Başarılı", message = "", onClose }) {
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

function Odeme() {
  const { paketAdi } = useParams();
  const navigate = useNavigate();
  const { currentUser, updateUser } = useAuth();

  // ödeme sonrası popup kontrolü
  const [successOpen, setSuccessOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const openSuccess = (msg) => {
    setSuccessMsg(msg || "Aboneliğiniz güncellendi!");
    setSuccessOpen(true);
    setTimeout(() => {
      setSuccessOpen(false);
      navigate('/profil/abonelik');
    }, 1200);
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    // 1) Ödeme simülasyonu (gerçekte provider entegrasyonu olur)
    console.log(`Payment successful for ${paketAdi} plan.`);

    // 2) Paket -> ay çevir
    let monthsToAdd = 0;
    if (paketAdi === 'Aylık') monthsToAdd = 1;
    if (paketAdi === '3 Aylık') monthsToAdd = 3;
    if (paketAdi === '6 Aylık') monthsToAdd = 6;
    if (paketAdi === 'Yıllık Pro') monthsToAdd = 12;

    // 3) Yeni bitiş tarihi
    const newEndDate = moment().add(monthsToAdd, 'months').toISOString();

    // 4) Yeni abonelik objesi
    const newSubscription = {
      plan: paketAdi,
      status: 'active',
      endDate: newEndDate,
    };

    // 5) Firestore/Context güncelle (yalnızca gerekli alan)
    try {
      if (typeof updateUser === 'function') {
        await updateUser({ subscription: newSubscription });
      } else {
        // Fallback: localStorage (uygulaman buna bakıyorsa iş görür)
        const updatedUser = { ...(currentUser || {}), subscription: newSubscription };
        localStorage.setItem('talepify_current_user', JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.warn('Abonelik güncellenemedi:', err);
    }

    // 6) Üst-orta değil, tam ekran ortası MODAL (LoginPage ile aynı)
    openSuccess(`${paketAdi} aboneliğiniz başarıyla başlatıldı / uzatıldı!`);
  };

  return (
    <div className="payment-container">
      {/* Başarı modalı */}
      <SuccessModal
        open={successOpen}
        title="Başarılı!"
        message={successMsg}
        onClose={() => { setSuccessOpen(false); navigate('/profil/abonelik'); }}
      />

      <h1>Ödeme Ekranı</h1>
      <p className="payment-summary">
        Seçilen Paket: <span>{paketAdi}</span>
      </p>

      <form className="payment-form" onSubmit={handlePayment}>
        <div className="form-group">
          <label>Kart Üzerindeki İsim</label>
          <input type="text" placeholder="Ad Soyad" required />
        </div>
        <div className="form-group">
          <label>Kart Numarası</label>
          <input type="text" placeholder="0000 0000 0000 0000" required />
        </div>
        <div className="card-expiry-cvc">
          <div className="form-group">
            <label>Son Kullanma Tarihi</label>
            <input type="text" placeholder="AA/YY" required />
          </div>
          <div className="form-group">
            <label>CVC</label>
            <input type="text" placeholder="123" required />
          </div>
        </div>

        <button type="submit" className="submit-payment-btn">Ödemeyi Tamamla</button>
      </form>

      <div className="payment-options">
        <h3>Veya</h3>
        <button
          className="eft-button"
          onClick={() => alert('Havale/EFT bilgileri için lütfen bizimle iletişime geçin.')}
        >
          Havale/EFT ile Öde
        </button>
      </div>
    </div>
  );
}

export default Odeme;
