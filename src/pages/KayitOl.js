// src/pages/KayitOl.js
import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaUserCircle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { turkishCities } from "../data/cities";
import "./KayitOl.css";

const CLOUDINARY_CLOUD_NAME = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || "dutsz2qlo";
const CLOUDINARY_UPLOAD_PRESET = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET || "armenkuL_preset";

/* ===== 6 kutucuklu OTP (LoginPage ile aynı) ===== */
function OtpSix({ value, onChange, disabled }) {
  const inputsRef = useRef([]);
  const vals = String(value || "").split("").slice(0, 6);
  while (vals.length < 6) vals.push("");

  const setAt = (i, ch) => { const next = [...vals]; next[i] = ch; onChange(next.join("")); };
  const handleChange = (i, e) => {
    const text = e.target.value.replace(/\D+/g, "");
    if (!text) { setAt(i, ""); return; }
    if (text.length === 1) {
      setAt(i, text);
      if (i < 5) inputsRef.current[i + 1]?.focus();
    } else {
      const chars = text.slice(0, 6).split("");
      const next = [];
      for (let k = 0; k < 6; k++) next[k] = chars[k] || vals[k];
      onChange(next.join(""));
      const last = Math.min(5, i + text.length - 1);
      inputsRef.current[last]?.focus();
    }
  };
  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      if (vals[i]) setAt(i, "");
      else if (i > 0) { inputsRef.current[i - 1]?.focus(); setAt(i - 1, ""); }
    }
    if (e.key === "ArrowLeft" && i > 0) inputsRef.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) inputsRef.current[i + 1]?.focus();
  };

  return (
    <div className="otp-inputs">
      {vals.map((ch, i) => (
        <input
          key={i}
          className="otp-box"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={ch}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          ref={(el) => (inputsRef.current[i] = el)}
        />
      ))}
    </div>
  );
}

/* ===== Koyu temalı merkez başarı modalı (LoginPage ile birebir) ===== */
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

function KayitOl() {
  const navigate = useNavigate();
  const { sendOtp, confirmOtp, saveProfileAfterOtp } = useAuth();

  const [step, setStep] = useState(1); // 1: tel+şifre, 2: OTP, 3: foto, 4: isim/ofis/şehir, 5: sosyal
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Step 1
  const [phone, setPhone] = useState(""); // +90...
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");

  // Step 2
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [resendCountdown, setResendCountdown] = useState(0);
  const timerRef = useRef(null);

  // Step 3 - Profil resmi
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState(null);

  // Step 4 - Kimlik ve uzmanlık
  const [name, setName] = useState("");
  const [officeName, setOfficeName] = useState("");
  const [city, setCity] = useState("");

  // Step 5 - Sosyal (opsiyonel)
  const [socialInstagram, setSocialInstagram] = useState("");
  const [socialFacebook, setSocialFacebook] = useState("");
  const [socialYoutube, setSocialYoutube] = useState("");

  // Başarı modal state (LoginPage ile aynı davranış)
  const [successOpen, setSuccessOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const openSuccess = (msg) => {
    setSuccessMsg(msg || "İşlem başarılı!");
    setSuccessOpen(true);
    setTimeout(() => { setSuccessOpen(false); navigate("/"); }, 1200);
  };

  const startCountdown = (secs = 30) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setResendCountdown(secs);
    timerRef.current = setInterval(() => {
      setResendCountdown((s) => {
        if (s <= 1) { clearInterval(timerRef.current); timerRef.current = null; return 0; }
        return s - 1;
      });
    }, 1000);
  };

  // --- Adım 1: Telefon + Şifre ---
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErr("");

    if (!phone.startsWith("+")) return setErr("Telefonu +90... formatında girin.");
    if (!password || password.length < 6) return setErr("Şifre en az 6 karakter olmalı.");
    if (password !== password2) return setErr("Şifreler eşleşmiyor.");

    try {
      setLoading(true);
      const result = await sendOtp(phone);
      setConfirmationResult(result);
      setOtp("");
      setStep(2);
      startCountdown(30); // ilk gönderimde geri sayım
    } catch (error) {
      setErr("Doğrulama kodu gönderilemedi: " + (error?.message || error));
    } finally {
      setLoading(false);
    }
  };

  // --- Adım 2: OTP Doğrula ---
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErr("");

    if (String(otp).length !== 6) return setErr("6 haneli doğrulama kodu girin.");
    if (!confirmationResult) return setErr("Doğrulama başlatılamadı. Lütfen geri dönüp yeniden kod gönderin.");

    try {
      setLoading(true);
      await confirmOtp(confirmationResult, otp);
      setStep(3); // Profil resmi adımı
    } catch (error) {
      setErr("Doğrulama hatalı: " + (error?.message || error));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0) return;
    setErr("");
    try {
      setLoading(true);
      const res = await sendOtp(phone);
      setConfirmationResult(res);
      startCountdown(30);
    } catch (e) {
      setErr("Kod yeniden gönderilemedi: " + (e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  // --- Adım 3: Profil Resmi seç ---
  const handleProfileImageChange = (e) => {
    const file = e.target.files?.[0];
    setProfileImageFile(file || null);
    setProfileImagePreview(file ? URL.createObjectURL(file) : null);
  };

  // --- Son Kayıt: Tüm verileri kaydet ---
  const handleFinish = async (e) => {
    e.preventDefault();
    setErr("");

    if (!name || !officeName || !city) return setErr("İsim, ofis adı ve şehir zorunludur.");

    let profilePictureUrl = "";
    try {
      setLoading(true);

      if (profileImageFile) {
        if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
          throw new Error("Cloudinary ayarları eksik (.env).");
        }
        const fd = new FormData();
        fd.append("file", profileImageFile);
        fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
        const res = await axios.post(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
          fd
        );
        profilePictureUrl = res.data.secure_url;
      }

      await saveProfileAfterOtp({
        name,
        officeName,
        city,
        password, // context içinde hash’lenecek
        socialInstagram,
        socialFacebook,
        socialYoutube,
        profilePicture: profilePictureUrl,
        phone,
      });

      // ÖNCE modalı göster, sonra yönlendir (LoginPage davranışıyla aynı)
      openSuccess("Kaydınız tamamlanmıştır. 3 günlük deneme sürümü aktifleştirilmiştir.");
    } catch (error) {
      setErr("Kayıt tamamlanamadı: " + (error?.message || error));
    } finally {
      setLoading(false);
    }
  };

  const goNext = () => setStep((s) => s + 1);
  const goBack = () => setStep((s) => Math.max(1, s - 1));

  return (
    <div className="auth-container">
      {/* Başarı Modalı (kayıt tamamlandı) */}
      <SuccessModal
        open={successOpen}
        title="Başarılı!"
        message={successMsg}
        onClose={() => { setSuccessOpen(false); navigate("/"); }}
      />

      <form
        className="auth-form"
        onSubmit={
          step === 1 ? handleSendOtp :
          step === 2 ? handleVerifyOtp :
          step >= 3 ? handleFinish : (e) => e.preventDefault()
        }
      >
        <h2>Emlakçı Olarak Kayıt Olun</h2>
        {err && <p className="error-message">{err}</p>}

        {/* STEP 1: Telefon + Şifre */}
        {step === 1 && (
          <>
            <div className="form-group">
              <label>Telefon</label>
              <input
                type="tel"
                name="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+90..."
                required
              />
            </div>
            <div className="form-group">
              <label>Şifre</label>
              <input
                type="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Şifre Tekrar</label>
              <input
                type="password"
                name="password2"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Gönderiliyor..." : "Doğrulama Kodu Gönder"}
            </button>
          </>
        )}

        {/* STEP 2: OTP (6 kutucuk) + Geri + Kodu Tekrar Gönder */}
        {step === 2 && (
          <>
            <div className="form-group">
              <label>SMS Doğrulama Kodu</label>
              <OtpSix value={otp} onChange={setOtp} disabled={loading} />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                className="auth-button"
                onClick={() => { goBack(); }}
                disabled={loading}
              >
                Geri
              </button>

              <button
                type="submit"
                className="auth-button"
                disabled={loading || String(otp).length !== 6}
              >
                {loading ? "Kontrol ediliyor..." : "Onayla"}
              </button>
            </div>

            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                className="auth-button"
                onClick={handleResendOtp}
                disabled={loading || resendCountdown > 0}
              >
                {loading
                  ? "Gönderiliyor..."
                  : resendCountdown > 0
                    ? `Kodu Tekrar Gönder (${resendCountdown}s)`
                    : "Kodu Tekrar Gönder"}
              </button>
            </div>
          </>
        )}

        {/* STEP 3: PROFİL RESMİ */}
        {step === 3 && (
          <>
            <div className="profile-image-upload">
              <label htmlFor="profilePictureInput" className="profile-image-label">
                {profileImagePreview ? (
                  <img src={profileImagePreview} alt="Profil Önizleme" className="profile-image-preview" />
                ) : (
                  <div className="profile-image-placeholder">
                    <FaUserCircle size={60} />
                    <span>+ Resim Ekle</span>
                  </div>
                )}
              </label>
              <input
                id="profilePictureInput"
                type="file"
                accept="image/*"
                onChange={handleProfileImageChange}
                style={{ display: "none" }}
              />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="auth-button" onClick={goBack} disabled={loading}>Geri</button>
              <button type="button" className="auth-button" onClick={goNext} disabled={loading}>Devam Et</button>
            </div>
          </>
        )}

        {/* STEP 4: İsim / Ofis / Şehir */}
        {step === 4 && (
          <>
            <div className="form-group">
              <label>İsim Soyisim</label>
              <input type="text" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Ofis Adı</label>
              <input type="text" name="officeName" value={officeName} onChange={(e) => setOfficeName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Uzmanlık Bölgeniz (Şehir)</label>
              <select name="city" value={city} onChange={(e) => setCity(e.target.value)} required>
                <option value="">Şehir Seçiniz...</option>
                {turkishCities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="auth-button" onClick={goBack} disabled={loading}>Geri</button>
              <button type="button" className="auth-button" onClick={goNext} disabled={loading}>Devam Et</button>
            </div>
          </>
        )}

        {/* STEP 5: Sosyal Medya + Kaydı Tamamla */}
        {step === 5 && (
          <>
            <div className="form-group">
              <label>Instagram Adresiniz (Opsiyonel)</label>
              <input type="text" name="socialInstagram" value={socialInstagram} onChange={(e) => setSocialInstagram(e.target.value)} placeholder="https://..." />
            </div>
            <div className="form-group">
              <label>Facebook Adresiniz (Opsiyonel)</label>
              <input type="text" name="socialFacebook" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} placeholder="https://..." />
            </div>
            <div className="form-group">
              <label>Youtube Adresiniz (Opsiyonel)</label>
              <input type="text" name="socialYoutube" value={socialYoutube} onChange={(e) => setSocialYoutube(e.target.value)} placeholder="https://..." />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="auth-button" onClick={goBack} disabled={loading}>Geri</button>
              <button type="submit" className="auth-button" disabled={loading}>
                {loading ? "Kaydediliyor..." : "Kaydı Tamamla"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

export default KayitOl;
