// src/pages/SifremiUnuttum.jsx
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function SifremiUnuttum() {
  const { setPasswordForCurrentUser } = useAuth();

  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [popup, setPopup] = useState(false);
  const [error, setError] = useState("");

  const onSave = async (e) => {
    e.preventDefault();
    setError("");
    if (!phone) return setError("Telefon zorunlu.");
    if (!newPassword || newPassword.length < 6) return setError("Şifre en az 6 karakter olmalı.");
    if (newPassword !== confirmPassword) return setError("Şifreler eşleşmiyor.");

    try {
      setLoading(true);
      const ok = await setPasswordForCurrentUser(newPassword, phone);
      if (ok) {
        setPopup(true);
        setTimeout(() => { window.location.href = "/login"; }, 1500);
      } else {
        setError("Şifre güncellenemedi.");
      }
    } catch (err) {
      setError(err?.message || "Şifre güncellenemedi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-4 border rounded bg-white shadow">
      <h2 className="text-xl font-bold mb-4">Şifremi Unuttum</h2>

      {error && <div className="bg-red-100 text-red-700 p-2 mb-3 rounded">{error}</div>}

      <form onSubmit={onSave} className="space-y-3">
        <input
          type="tel"
          placeholder="Telefon Numarası (örn. 05xx...)"
          className="w-full p-2 border rounded"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          type="password"
          placeholder="Yeni Şifre"
          className="w-full p-2 border rounded"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="Yeni Şifre (Tekrar)"
          className="w-full p-2 border rounded"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <button className="w-full bg-black text-white p-2 rounded" disabled={loading}>
          {loading ? "Kaydediliyor..." : "Şifreyi Güncelle"}
        </button>
      </form>

      {popup && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50">
          <div className="bg-white text-black rounded-lg p-6 shadow-xl">
            <p className="text-lg font-semibold">Şifre başarıyla güncellendi</p>
            <p className="text-sm mt-2">Giriş ekranına yönlendiriliyorsunuz...</p>
          </div>
        </div>
      )}
    </div>
  );
}
