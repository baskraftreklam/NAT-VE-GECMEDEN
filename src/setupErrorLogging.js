// src/setupErrorLogging.js

// Senkron hatalar
window.onerror = function (message, source, lineno, colno, error) {
  console.error("[window.onerror]", { message, source, lineno, colno, error });
};

// Yakalanmamış promise reddedilmeleri
window.addEventListener("unhandledrejection", (event) => {
  console.error("[unhandledrejection]", event.reason || event);
});

// İsteğe bağlı: fetch timeoutları yakalamak için helper (kullanmak istersen)
// export async function withTimeout(promise, ms = 10000) {
//   let t;
//   const timeout = new Promise((_, rej) => (t = setTimeout(() => rej(new Error(`Timeout (${ms}ms)`)), ms)));
//   try {
//     const result = await Promise.race([promise, timeout]);
//     return result;
//   } finally {
//     clearTimeout(t);
//   }
// }
