// src/data/requestApi.js
import {
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase";

// Tüm talepler aynı koleksiyon: "talepifyproje"
// Portföy ile karışmasın diye docType: "request" şart koyuyoruz.

export async function createRequest({ data, currentUser }) {
  const agentId = currentUser?.uid || currentUser?.id || null;

  const payload = {
    ...data,
    docType: "request",             // 🔴 kritik ayrım
    publishToPool: !!data.publishToPool,
    createdAt: serverTimestamp(),   // tarih
    status: data.status || "Yeni",
    agentId,                        // talebi açan
  };

  await addDoc(collection(db, "talepifyproje"), payload);
  return true;
}

// Havuz: publishToPool=true & docType=request
export function subscribeDemandPool(cb, errCb) {
  // orderBy(createdAt) indeks isteyebilir; önce where+orderBy ile deneriz:
  try {
    const q = query(
      collection(db, "talepifyproje"),
      where("docType", "==", "request"),
      where("publishToPool", "==", true),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, cb, errCb);
    return unsub;
  } catch (e) {
    // Indeks yoksa orderBy'sız fallback:
    const q2 = query(
      collection(db, "talepifyproje"),
      where("docType", "==", "request"),
      where("publishToPool", "==", true)
    );
    const unsub = onSnapshot(q2, cb, errCb);
    return unsub;
  }
}

// Kendi taleplerim: agentId = currentUser.uid
export function subscribeMyRequests({ currentUser }, cb, errCb) {
  const uid = currentUser?.uid || currentUser?.id || "__none__";
  try {
    const q = query(
      collection(db, "talepifyproje"),
      where("docType", "==", "request"),
      where("agentId", "==", uid),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, cb, errCb);
    return unsub;
  } catch (e) {
    const q2 = query(
      collection(db, "talepifyproje"),
      where("docType", "==", "request"),
      where("agentId", "==", uid)
    );
    const unsub = onSnapshot(q2, cb, errCb);
    return unsub;
  }
}
