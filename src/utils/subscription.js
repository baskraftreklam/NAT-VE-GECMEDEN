// src/utils/subscription.js
export function isSubscriptionActive(sub) {
  if (!sub) return false;
  const now = Date.now();
  const end = sub.endDate ? new Date(sub.endDate).getTime() : 0;
  if (!end || end <= now) return false;

  const status = String(sub.status || '').toLowerCase();
  // active veya trialing ve bitiş tarihi gelecek ise aktiftir
  return status === 'active' || status === 'trialing';
}
