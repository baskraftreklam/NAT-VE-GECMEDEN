// src/App.js
import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Route, Routes, Navigate, Link } from "react-router-dom";

import SeedMega from "./pages/SeedMega";
import Header from "./components/Header";
import PortfolioList from "./pages/PortfolioList";
import PortfolioDetail from "./pages/PortfolioDetail";
import AddPortfolio from "./pages/AddPortfolio";
import LoginPage from "./pages/LoginPage";
import Profil from "./pages/Profil";
import EditProfile from "./pages/EditProfile";
import ProtectedRoute from "./components/ProtectedRoute";
import SuperAdminRoute from "./components/SuperAdminRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

import mockData from "./data/db.json";
import RequestList from "./pages/RequestList";
import Calendar from "./pages/Calendar";
import RequestForm from "./pages/RequestForm";
import KayitOl from "./pages/KayitOl";
import DemandPool from "./pages/DemandPool";
import Abonelik from "./pages/Abonelik";
import Paketler from "./pages/Paketler";
import Odeme from "./pages/Odeme";
import AdminPanel from "./pages/AdminPanel";
import SifremiUnuttum from "./pages/SifremiUnuttum";

import moment from "moment";

import "./utils/fixLeafletIcon";
import "./index.css";

import { db } from "./firebase";
import {
  collection,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
  getDoc,
  onSnapshot,
} from "firebase/firestore";

/* ===== Kısa Başarı Popup Bileşeni ===== */
function SuccessModalShort({ open, text = "Portföy kaydedilmiştir.", onClose }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-dark" onClick={(e) => e.stopPropagation()}>
        <div className="checkmark">
          <div className="checkmark_circle"></div>
          <div className="checkmark_stem"></div>
          <div className="checkmark_kick"></div>
        </div>
        <h3 className="modal-title" style={{ marginTop: 8 }}>{text}</h3>
      </div>
    </div>
  );
}

/* ===== Abonelik aktif mi? (trial dahil) ===== */
function isSubscriptionActive(sub) {
  if (!sub) return false;
  const end = sub?.endDate ? new Date(sub.endDate).getTime() : 0;
  if (!end || end <= Date.now()) return false;
  const status = String(sub.status || "").toLowerCase();
  return status === "active" || status === "trialing";
}

/* ===== Giriş yapmayanlar için tanıtım kartı ===== */
function LandingCard() {
  return (
    <div className="container">
      <div className="request-card" style={{ marginTop: 24 }}>
        <div className="request-card-header">
          <h3 className="agent-name" style={{ margin: 0 }}>
            Talepify — Portföy & Talep Yönetimini Kolaylaştır
          </h3>
        </div>
        <div className="request-details-grid">
          <div className="request-detail-item">
            <strong>Portföy Yönetimi</strong>
            <span>İlan ekle, yönet, paylaş.</span>
          </div>
          <div className="request-detail-item">
            <strong>Talep Havuzu</strong>
            <span>Şehrinizdeki talepleri gör, eşleştir.</span>
          </div>
          <div className="request-detail-item">
            <strong>3 Gün Ücretsiz</strong>
            <span>Hemen üye ol, denemeyi başlat.</span>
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

/* ===== Deneme/abonelik bitmiş kullanıcıya bilgi kartı ===== */
function TrialExpiredCard() {
  return (
    <div className="container">
      <div className="request-card" style={{ marginTop: 24 }}>
        <div className="request-card-header">
          <h3 className="agent-name" style={{ margin: 0 }}>Deneme Süreniz Sona Erdi</h3>
        </div>
        <div className="request-details-grid">
          <div className="request-detail-item">
            <strong>Devam Etmek İçin</strong>
            <span>Paket seçerek aboneliğinizi başlatın.</span>
          </div>
        </div>
        <div className="matching-section" style={{ borderTop: "1px dashed var(--border-color)" }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/paketler" className="view-matches-btn">Paketleri Gör</Link>
            <Link to="/profil/abonelik" className="view-matches-btn" style={{ background: "var(--primary-hover-color)" }}>
              Aboneliğim
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { currentUser } = useAuth();

  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState(mockData.users || []);
  const [requests, setRequests] = useState([]); // RT talepler
  const [appointments, setAppointments] = useState(mockData.appointments || []);

  const [savePop, setSavePop] = useState({ open: false, text: "" });

  // --- PORTFÖYLER ---
  const fetchProperties = async () => {
    try {
      const colRef = collection(db, "talepifyproje");
      const qRef = query(colRef, orderBy("createdAt", "desc"));
      const snap = await getDocs(qRef);
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((x) => x.ownerId !== undefined && x.ownerId !== null);
      setProperties(list);
    } catch (err) {
      console.error("Portföyleri çekerken hata:", err);
      try {
        const snap = await getDocs(collection(db, "talepifyproje"));
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((x) => x.ownerId !== undefined && x.ownerId !== null);
        setProperties(list);
      } catch (e2) {
        console.error("Portföy fallback okuma hatası:", e2);
      }
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  // --- TALEPLER: sadece docType === "request" olanları dinle ---
  useEffect(() => {
    const colRef = collection(db, "talepifyproje");

    const toMillis = (createdAt) => {
      if (!createdAt) return 0;
      if (typeof createdAt === "number") return createdAt;
      if (typeof createdAt === "string") {
        const t = Date.parse(createdAt);
        return isNaN(t) ? 0 : t;
      }
      if (createdAt?.toMillis) return createdAt.toMillis();
      if (createdAt?.seconds) return createdAt.seconds * 1000;
      if (createdAt instanceof Date) return createdAt.getTime();
      return 0;
    };

    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const all = snap.docs.map((docx) => ({ id: docx.id, ...docx.data() }));
        const reqs = all
          .filter((d) => d?.docType === "request")
          .map((r) => ({ ...r, _createdAtMillis: toMillis(r.createdAt) }))
          .sort((a, b) => (b._createdAtMillis || 0) - (a._createdAtMillis || 0));
        setRequests(reqs);
      },
      (err) => console.error("Requests RT hatası:", err)
    );

    return () => unsub && unsub();
  }, []);

  // --- PORTFÖY İşlemleri ---
  const handleDeletePortfolio = async (id) => {
    if (!id) return;
    if (!window.confirm("Bu portföyü kalıcı olarak silmek istediğinizden emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, "talepifyproje", String(id)));
      await fetchProperties();
    } catch (err) {
      console.error("Silme hatası:", err);
      alert("Portföy silinirken hata oluştu.");
    }
  };

  const handleAddPortfolio = async (newPortfolio) => {
    try {
      const owner = (currentUser && (currentUser.uid || currentUser.id)) || null;
      const dataToSave = {
        ...newPortfolio,
        ownerId: newPortfolio?.ownerId ?? owner,
        isPublished:
          typeof newPortfolio?.isPublished === "boolean" ? newPortfolio.isPublished : true,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, "talepifyproje"), dataToSave);
      await fetchProperties();
      setSavePop({ open: true, text: "Yeni portföy kaydedilmiştir." });
      setTimeout(() => setSavePop({ open: false, text: "" }), 1200);
    } catch (err) {
      console.error("Ekleme hatası:", err);
      alert("Portföy eklenirken bir hata oluştu.");
    }
  };

  const handleUpdatePortfolio = async (id, updatedData) => {
    try {
      if (!id) return alert("Güncelleme yapılamadı: Kayıt id'si bulunamadı.");
      const payload = { ...updatedData };
      if (payload.hasOwnProperty("createdAt")) delete payload.createdAt;
      await updateDoc(doc(db, "talepifyproje", String(id)), payload);
      await fetchProperties();
      setSavePop({ open: true, text: "Portföy kaydedilmiştir." });
      setTimeout(() => setSavePop({ open: false, text: "" }), 1200);
    } catch (err) {
      console.error("Güncelleme hatası:", err);
      alert("Portföy güncellenirken hata oluştu.");
    }
  };

  const handleTogglePortfolioVisibility = async (id) => {
    try {
      const ref = doc(db, "talepifyproje", String(id));
      const snap = await getDoc(ref);
      if (!snap.exists()) return;
      const current = snap.data();
      const next = !(current?.isPublished === true);
      await updateDoc(ref, { isPublished: next });
      setProperties((prev) => prev.map((p) => (String(p.id) === String(id) ? { ...p, isPublished: next } : p)));
      await fetchProperties();
    } catch (err) {
      console.error("Görünürlük güncellenemedi:", err);
      alert("Görünürlük güncellenemedi.");
    }
  };

  // --- TALEP İşlemleri ---
  const handleAddRequest = async (newRequestData) => {
    try {
      const payload = {
        ...newRequestData,
        docType: "request",
        publishToPool: !!newRequestData.publishToPool,
        createdAt: serverTimestamp(),
        agentId: newRequestData.agentId ?? (currentUser ? (currentUser.uid || currentUser.id) : null),
      };
      await addDoc(collection(db, "talepifyproje"), payload);
      setSavePop({ open: true, text: "Talep kaydedildi." });
      setTimeout(() => setSavePop({ open: false, text: "" }), 1200);
    } catch (err) {
      console.error("Talep ekleme hatası:", err);
      alert("Talep eklenirken bir hata oluştu.");
    }
  };

  const handleUpdateRequestStatus = async (requestId, newStatus) => {
    try {
      if (!requestId) return;
      await updateDoc(doc(db, "talepifyproje", String(requestId)), { status: newStatus });
    } catch (e) {
      console.warn("Durum güncelleme Firestore hatası:", e?.message);
    } finally {
      setRequests((prev) => prev.map((r) => (String(r.id) === String(requestId) ? { ...r, status: newStatus } : r)));
    }
  };

  // Abonelik yoksa TrialExpiredCard göster
  const withActiveSubscription = (node) => {
    if (!currentUser) return <Navigate to="/admin/login" replace />;
    return isSubscriptionActive(currentUser.subscription) ? node : <TrialExpiredCard />;
  };

  return (
    <Router>
      <Header />

      <SuccessModalShort
        open={savePop.open}
        text={savePop.text}
        onClose={() => setSavePop({ open: false, text: "" })}
      />

      <main className="container">
        <Routes>
          {/* PUBLIC "/" */}
          <Route
            path="/"
            element={
              currentUser ? (
                <PortfolioList
                  properties={properties}
                  onDeletePortfolio={handleDeletePortfolio}
                />
              ) : (
                <LandingCard />
              )
            }
          />

          {/* public */}
          <Route path="/portfolio/:id" element={<PortfolioDetail properties={properties} users={users} />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/kayit-ol" element={<KayitOl />} />
          <Route path="/sifremi-unuttum" element={<SifremiUnuttum />} />
          <Route path="/seed-mega" element={<SeedMega />} />

          {/* abonelik bitiş sayfası */}
          <Route path="/trial-expired" element={<TrialExpiredCard />} />

          {/* ABONELİK GEREKTİRMEYEN ÜYE SAYFALARI (giriş şart) */}
          <Route path="/profil/abonelik" element={<ProtectedRoute><Abonelik /></ProtectedRoute>} />
          <Route path="/paketler" element={<ProtectedRoute><Paketler /></ProtectedRoute>} />
          <Route path="/odeme/:paketAdi" element={<ProtectedRoute><Odeme /></ProtectedRoute>} />

          {/* ABONELİK/ TRIAL AKTİF GEREKTİREN SAYFALAR */}
          <Route
            path="/profil"
            element={
              <ProtectedRoute>
                {withActiveSubscription(
                  <Profil
                    properties={properties}
                    onDeletePortfolio={handleDeletePortfolio}
                    onToggleVisibility={handleTogglePortfolioVisibility}
                  />
                )}
              </ProtectedRoute>
            }
          />
          <Route
            path="/profil/duzenle"
            element={
              <ProtectedRoute>
                {withActiveSubscription(<EditProfile />)}
              </ProtectedRoute>
            }
          />

          <Route
            path="/super-admin"
            element={
              <SuperAdminRoute>
                <AdminPanel
                  users={users}
                  onExtendSubscription={(userId) => {
                    if (window.confirm("Bu kullanıcının aboneliğini 1 ay uzatmak istediğinizden emin misiniz?")) {
                      setUsers((prevUsers) =>
                        prevUsers.map((user) => {
                          if (user.id === userId && user.subscription) {
                            const newEndDate = moment(user.subscription.endDate).add(1, "month").toISOString();
                            return { ...user, subscription: { ...user.subscription, status: "active", endDate: newEndDate } };
                          }
                          return user;
                        })
                      );
                      alert("Abonelik başarıyla uzatıldı.");
                    }
                  }}
                  onDeleteUser={(userId) => {
                    if (window.confirm("Bu kullanıcıyı ve tüm portföylerini kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.")) {
                      setUsers((prevUsers) => prevUsers.filter((user) => user.id !== userId));
                      setProperties((prevProps) => prevProps.filter((prop) => prop.ownerId !== userId));
                      alert("Kullanıcı ve portföyleri başarıyla silindi.");
                    }
                  }}
                />
              </SuperAdminRoute>
            }
          />

          <Route
            path="/talepler"
            element={
              <ProtectedRoute>
                {withActiveSubscription(
                  <RequestList
                    requests={requests}
                    properties={properties}
                    onUpdateRequestStatus={handleUpdateRequestStatus}
                  />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/talep-havuzu"
            element={
              <ProtectedRoute>
                {withActiveSubscription(
                  <DemandPool requests={requests} properties={properties} />
                )}
              </ProtectedRoute>
            }
          />

          {/* talep ekleme sayfası (FIX: onAddRequest props eklendi) */}
          <Route
            path="/talep-et"
            element={
              <ProtectedRoute>
                {withActiveSubscription(<RequestForm onAddRequest={handleAddRequest} />)}
              </ProtectedRoute>
            }
          />

          <Route
            path="/takvim"
            element={
              <ProtectedRoute>
                {withActiveSubscription(
                  <Calendar
                    appointments={appointments}
                    onAddAppointment={(ap) => {
                      const withId = { ...ap, id: Date.now() };
                      setAppointments((prev) => [withId, ...prev]);
                    }}
                  />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/add"
            element={
              <ProtectedRoute>
                {withActiveSubscription(<AddPortfolio onAddPortfolio={handleAddPortfolio} />)}
              </ProtectedRoute>
            }
          />

          <Route
            path="/edit/:id"
            element={
              <ProtectedRoute>
                {withActiveSubscription(
                  <AddPortfolio
                    properties={properties}
                    onUpdatePortfolio={handleUpdatePortfolio}
                  />
                )}
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
