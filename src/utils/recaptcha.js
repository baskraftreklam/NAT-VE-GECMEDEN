// src/utils/recaptcha.js
// reCAPTCHA tamamen devre dışı: uyumluluk stub'ları
export function getOrCreateRecaptcha() { return null; }
export const getInvisibleRecaptcha = getOrCreateRecaptcha;

// UI bazı yerlerde direkt buradan OTP isteyebilir:
export async function sendOtpToPhone(rawPhone) {
  const s = String(rawPhone || "").replace(/\s+/g, "");
  const e164 = s.startsWith("+") ? s : (s.startsWith("0") ? "+90" + s.slice(1) : (s.startsWith("5") && s.length === 10 ? "+90" + s : s));
  // ConfirmationResult benzeri stub
  return {
    verificationId: "noop",
    confirm: async (code) => ({ user: { uid: "local-"+Date.now(), phoneNumber: e164 } }),
  };
}
