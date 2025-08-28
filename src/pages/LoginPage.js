// src/pages/LoginPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./KayitOl.css";

/* ------- yardımcılar ------- */
const delays = [30, 60, 90];
const digits = (s = "") => String(s).replace(/\D+/g, "");
const otpKey = (kind, phone) => `otp_${kind}_${digits(phone || "")}`;

/* rate-limit & lock */
function useOtpGuard(kind, phone) {
  const storageKey = useMemo(() => otpKey(kind, phone), [kind, phone]);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const obj = JSON.parse(raw);
        setAttempt(obj.attempt || 0);
        setFailed(obj.failed || 0);
        setLockUntil(obj.lockUntil || 0);
      } else {
        setAttempt(0); setFailed(0); setLockUntil(0);
      }
      setCountdown(0);
    } catch {
      setAttempt(0); setFailed(0); setLockUntil(0); setCountdown(0);
    }
  }, [storageKey]);

  const startCountdownForAttempt = (nextAttempt) => {
    const idx = Math.min(nextAttempt - 1, delays.length - 1);
    setCountdown(delays[idx]);
  };

  const timerRef = useRef(null);
  useEffect(() => {
    if (countdown <= 0) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((c) => (c <= 1 ? (clearInterval(timerRef.current), timerRef.current = null, 0) : c - 1));
    }, 1000);
    return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } };
  }, [countdown]);

  const [lockRemain, setLockRemain] = useState(0);
  const lockRef = useRef(null);
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const remain = Math.max(0, Math.floor((lockUntil - now) / 1000));
      setLockRemain(remain);
      if (remain <= 0 && lockRef.current) { clearInterval(lockRef.current); lockRef.current = null; }
    };
    if (lockUntil > Date.now()) {
      tick();
      if (lockRef.current) clearInterval(lockRef.current);
      lockRef.current = setInterval(tick, 1000);
    } else {
      setLockRemain(0);
      if (lockRef.current) { clearInterval(lockRef.current); lockRef.current = null; }
    }
    return () => { if (lockRef.current) { clearInterval(lockRef.current); lockRef.current = null; } };
  }, [lockUntil]);

  return {
    attempt, failed, lockUntil, lockRemain, countdown,
    setAttempt: (n) => localStorage.setItem(storageKey, JSON.stringify({ attempt: n, failed, lockUntil })),
    setFailed: (n) => localStorage.setItem(storageKey, JSON.stringify({ attempt, failed: n, lockUntil })),
    setLockUntil: (ms) => localStorage.setItem(storageKey, JSON.stringify({ attempt, failed, lockUntil: ms })),
    startCountdownForAttempt,
    setCountdown, storageKey,
  };
}

/* 6 kutucuklu OTP */
function OtpSix({ value, onChange, disabled }) {
  const inputsRef = useRef([]);
  const vals = value.split("").slice(0, 6);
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

/* Koyu temalı merkez başarı modalı */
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

function LoginPage() {
  const navigate = useNavigate();
  const {
    sendOtp, confirmOtp, verifyPasswordForPhone,
    setPasswordForCurrentUser, logout,
    // ⬇️ EKLENDİ: gerçekten oturumu kuran fonksiyon
    loginWithPhonePassword,
  } = useAuth();

  const [step, setStep] = useState("login"); // login -> otp
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const guard = useOtpGuard("login", phone);

  const [toast, setToast] = useState({ open: false, text: "", type: "success" });
  const toastTimerRef = useRef(null);
  const showToast = (text, type = "success") => {
    setToast({ open: true, text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast({ open: false, text: "", type: "success" });
      toastTimerRef.current = null;
    }, 1200);
  };
  useEffect(() => () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); }, []);

  // Şifremi Unuttum
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState("phone"); // phone -> otp -> set
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotConfirm, setForgotConfirm] = useState(null);
  const [newPass, setNewPass] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const guardForgot = useOtpGuard("forgot", forgotPhone);

  // başarı modalı
  const [successOpen, setSuccessOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const openSuccess = (msg) => {
    setSuccessMsg(msg || "İşlem başarılı!");
    setSuccessOpen(true);
    setTimeout(() => { setSuccessOpen(false); navigate("/"); }, 1200);
  };

  /* ------- Login -------- */
  const handleLoginStart = async () => {
    setErr("");
    if (!phone) return setErr("Telefon girin.");
    if (!password) return setErr("Şifre girin.");
    if (guard.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guard.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      const res = await sendOtp(phone);
      setConfirmationResult(res);

      const prev = JSON.parse(localStorage.getItem(guard.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
      const nextAttempt = prev.attempt + 1;
      localStorage.setItem(guard.storageKey, JSON.stringify({ attempt: nextAttempt, failed: prev.failed, lockUntil: prev.lockUntil }));
      guard.startCountdownForAttempt(nextAttempt);

      setOtp(""); setStep("otp");
      showToast("Doğrulama kodu gönderildi", "success");
    } catch (e) {
      setErr("Giriş başlatılamadı: " + (e?.message || e));
      showToast("Giriş başlatılamadı", "error");
    } finally { setLoading(false); }
  };

  const handleVerifyOtp = async () => {
    setErr("");
    if (otp.length !== 6) return setErr("6 haneli kod girin.");
    if (guard.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guard.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      // 1) OTP'yi doğrula (stub da olsa imzayı koruyor)
      await confirmOtp(confirmationResult, otp);
      // 2) Şifre doğru mu kontrol et (opsiyonel ama iyi)
      await verifyPasswordForPhone(phone, password);
      // 3) *** GERÇEK OTURUMU KUR ***
      await loginWithPhonePassword(phone, password);

      // guard reset
      localStorage.setItem(guard.storageKey, JSON.stringify({ attempt: 0, failed: 0, lockUntil: 0 }));
      openSuccess("Giriş başarılı! Yönlendiriliyorsunuz…");
    } catch (e) {
      const prev = JSON.parse(localStorage.getItem(guard.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
      const f = prev.failed + 1;
      const lockUntil = f >= 5 ? Date.now() + 5 * 60 * 1000 : prev.lockUntil;
      localStorage.setItem(guard.storageKey, JSON.stringify({ attempt: prev.attempt, failed: f, lockUntil }));
      setErr(f >= 5 ? "Çok fazla hatalı deneme. 5 dakika kilitlendi." : (e?.message || String(e)));
      try { await logout(); } catch {}
      showToast("Giriş tamamlanamadı", "error");
      setStep("login");
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    setErr("");
    const prev = JSON.parse(localStorage.getItem(guard.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
    if (guard.countdown > 0) return;
    if (guard.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guard.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      const res = await sendOtp(phone);
      setConfirmationResult(res);

      const nextAttempt = prev.attempt + 1;
      localStorage.setItem(guard.storageKey, JSON.stringify({ attempt: nextAttempt, failed: prev.failed, lockUntil: prev.lockUntil }));
      guard.startCountdownForAttempt(nextAttempt);

      showToast("Kod yeniden gönderildi", "success");
    } catch (e) {
      showToast("Gönderilemedi: " + (e?.message || e), "error");
    } finally { setLoading(false); }
  };

  /* ------- Şifremi Unuttum -------- */
  const startForgot = async () => {
    setErr("");
    if (!forgotPhone) return setErr("Telefon girin.");
    if (guardForgot.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guardForgot.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      const res = await sendOtp(forgotPhone);
      setForgotConfirm(res);

      const prev = JSON.parse(localStorage.getItem(guardForgot.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
      const nextAttempt = prev.attempt + 1;
      localStorage.setItem(guardForgot.storageKey, JSON.stringify({ attempt: nextAttempt, failed: prev.failed, lockUntil: prev.lockUntil }));
      guardForgot.startCountdownForAttempt(nextAttempt);

      setForgotOtp(""); setForgotStep("otp");
      showToast("Doğrulama kodu gönderildi", "success");
    } catch (e) {
      setErr("Gönderilemedi: " + (e?.message || e));
      showToast("Gönderilemedi", "error");
    } finally { setLoading(false); }
  };

  const verifyForgotOtp = async () => {
    setErr("");
    if (forgotOtp.length !== 6) return setErr("6 haneli kod girin.");
    if (guardForgot.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guardForgot.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      await confirmOtp(forgotConfirm, forgotOtp);
      const prev = JSON.parse(localStorage.getItem(guardForgot.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
      localStorage.setItem(guardForgot.storageKey, JSON.stringify({ attempt: prev.attempt, failed: 0, lockUntil: 0 }));
      setForgotStep("set");
      showToast("Doğrulandı", "success");
    } catch (e) {
      const prev = JSON.parse(localStorage.getItem(guardForgot.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
      const f = prev.failed + 1;
      const lockUntil = f >= 5 ? Date.now() + 5 * 60 * 1000 : prev.lockUntil;
      localStorage.setItem(guardForgot.storageKey, JSON.stringify({ attempt: prev.attempt, failed: f, lockUntil }));
      setErr(f >= 5 ? "Çok fazla hatalı deneme. 5 dakika kilitlendi." : (e?.message || String(e)));
      showToast("Doğrulama başarısız", "error");
    } finally { setLoading(false); }
  };

  const resendForgot = async () => {
    setErr("");
    const prev = JSON.parse(localStorage.getItem(guardForgot.storageKey)) || { attempt: 0, failed: 0, lockUntil: 0 };
    if (guardForgot.countdown > 0) return;
    if (guardForgot.lockRemain > 0) return setErr(`Güvenlik kilidi: ${guardForgot.lockRemain} sn sonra tekrar deneyin.`);

    try {
      setLoading(true);
      const res = await sendOtp(forgotPhone);
      setForgotConfirm(res);

      const nextAttempt = prev.attempt + 1;
      localStorage.setItem(guardForgot.storageKey, JSON.stringify({ attempt: nextAttempt, failed: prev.failed, lockUntil: prev.lockUntil }));
      guardForgot.startCountdownForAttempt(nextAttempt);
    } catch {}
    finally { setLoading(false); }
  };

  const setNewPassword = async () => {
    setErr("");
    if (!newPass || newPass.length < 6) return setErr("Yeni şifre en az 6 karakter olmalı.");
    if (newPass !== newPass2) return setErr("Şifreler eşleşmiyor.");

    try {
      setLoading(true);
      const ok = await setPasswordForCurrentUser(newPass, forgotPhone);
      if (!ok) throw new Error("Şifre yazılamadı.");
      openSuccess("Şifreniz sıfırlandı. Yönlendiriliyorsunuz…");
    } catch (e) {
      setErr("Şifre güncellenemedi: " + (e?.message || e));
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-container">
      {/* Ortalı Toast */}
      {toast.open && (
        <div className={`toast ${toast.type === "error" ? "error" : "success"}`}>
          {toast.text}
        </div>
      )}

      {/* Başarı Modalı (giriş & reset) */}
      <SuccessModal
        open={successOpen}
        title="Başarılı!"
        message={successMsg}
        onClose={() => { setSuccessOpen(false); navigate("/"); }}
      />

      {!forgotMode ? (
        <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
          <h2>Giriş Yap</h2>
          {err && <p className="error-message">{err}</p>}

          {step === "login" && (
            <>
              <div className="form-group">
                <label>Telefon</label>
                <input placeholder="+90..." value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required />
              </div>
              <div className="form-group">
                <label>Şifre</label>
                <input placeholder="Şifreniz" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>

              <button type="button" className="auth-button" onClick={handleLoginStart} disabled={loading}>
                {loading ? <span className="btn-spinner" /> : "Doğrulama Kodu Gönder"}
              </button>

              <div className="auth-muted" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => { setForgotMode(true); setForgotStep("phone"); setForgotPhone(phone || ""); setErr(""); }}
                >
                  Şifreni mi unuttun?
                </button>
              </div>
            </>
          )}

          {step === "otp" && (
            <>
              <div className="form-group">
                <label>SMS Doğrulama Kodu</label>
                <OtpSix value={otp} onChange={setOtp} disabled={loading || guard.lockRemain > 0} />
              </div>

              {guard.lockRemain > 0 && <div className="auth-muted">Güvenlik kilidi: {guard.lockRemain}s</div>}

              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="auth-button" onClick={() => setStep("login")} disabled={loading}>Geri</button>
                <button type="button" className="auth-button" onClick={handleVerifyOtp} disabled={loading || otp.length !== 6 || guard.lockRemain > 0}>
                  {loading ? <span className="btn-spinner" /> : "Onayla"}
                </button>
              </div>

              <div style={{ marginTop: 12 }}>
                <button type="button" className="auth-button" onClick={handleResend} disabled={loading || guard.countdown > 0 || guard.lockRemain > 0}>
                  {loading
                    ? <span className="btn-spinner" />
                    : guard.countdown > 0
                      ? `Kodu Tekrar Gönder (${guard.countdown}s)`
                      : "Kodu Tekrar Gönder"}
                </button>
              </div>
            </>
          )}
        </form>
      ) : (
        <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
          <h2>Şifremi Unuttum</h2>
          {err && <p className="error-message">{err}</p>}

          {forgotStep === "phone" && (
            <>
              <div className="form-group">
                <label>Telefon</label>
                <input placeholder="+90..." value={forgotPhone} onChange={(e) => setForgotPhone(e.target.value)} type="tel" required />
              </div>
              <button type="button" className="auth-button" onClick={startForgot} disabled={loading}>
                {loading ? <span className="btn-spinner" /> : "Doğrulama Kodu Gönder"}
              </button>

              <div className="auth-muted" style={{ marginTop: 10 }}>
                <button type="button" className="text-link" onClick={() => setForgotMode(false)}>
                  Girişe dön
                </button>
              </div>
            </>
          )}

          {forgotStep === "otp" && (
            <>
              <div className="form-group">
                <label>SMS Doğrulama Kodu</label>
                <OtpSix value={forgotOtp} onChange={setForgotOtp} disabled={loading || guardForgot.lockRemain > 0} />
              </div>

              {guardForgot.lockRemain > 0 && <div className="auth-muted">Güvenlik kilidi: {guardForgot.lockRemain}s</div>}

              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="auth-button" onClick={() => setForgotStep("phone")} disabled={loading}>Geri</button>
                <button type="button" className="auth-button" onClick={verifyForgotOtp} disabled={loading || forgotOtp.length !== 6 || guardForgot.lockRemain > 0}>
                  {loading ? <span className="btn-spinner" /> : "Onayla"}
                </button>
              </div>

              <div style={{ marginTop: 12 }}>
                <button type="button" className="auth-button" onClick={resendForgot} disabled={loading || guardForgot.countdown > 0 || guardForgot.lockRemain > 0}>
                  {loading
                    ? <span className="btn-spinner" />
                    : guardForgot.countdown > 0
                      ? `Kodu Tekrar Gönder (${guardForgot.countdown}s)`
                      : "Kodu Tekrar Gönder"}
                </button>
              </div>
            </>
          )}

          {forgotStep === "set" && (
            <>
              <div className="form-group">
                <label>Yeni Şifre</label>
                <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="En az 6 karakter" required />
              </div>
              <div className="form-group">
                <label>Yeni Şifre (Tekrar)</label>
                <input type="password" value={newPass2} onChange={(e) => setNewPass2(e.target.value)} required />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="auth-button" onClick={() => setForgotMode(false)} disabled={loading}>İptal</button>
                <button type="button" className="auth-button" onClick={setNewPassword} disabled={loading || !newPass || !newPass2}>
                  {loading ? <span className="btn-spinner" /> : "Şifreyi Güncelle"}
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
}

export default LoginPage;
