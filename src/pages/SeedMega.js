// src/pages/SeedMega.jsx
import React, { useMemo, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

/**
 * Çok şehirli – çok tipli demo seed aracı.
 * - Şehirler: Samsun/Atakum ağırlık + İstanbul, Ankara, İzmir, Antalya
 * - Tipler: Daire, Villa, Arsa
 * - Durum: Satılık / Kiralık
 * - Görseller: Unsplash telifsiz örnek linkler
 */

const IMAGES = {
  Daire: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1505691723518-36a5ac3b2b8d?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1505692794403-34d4982f88aa?q=80&w=1600&auto=format&fit=crop",
  ],
  Villa: [
    "https://images.unsplash.com/photo-1505691723518-36a5ac3b2b8d?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1505692794403-34d4982f88aa?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1502005097973-6a7082348e28?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1523217582562-09d0def993a6?q=80&w=1600&auto=format&fit=crop",
  ],
  Arsa: [
    "https://images.unsplash.com/photo-1482192596544-9eb780fc7f66?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1473447216490-5200b5f0f595?q=80&w=1600&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1437419764061-2473afe69fc2?q=80&w=1600&auto=format&fit=crop",
  ],
};

const CITIES = [
  { city: "Samsun", district: "Atakum", hoods: ["Denizevleri", "Mimar Sinan", "Balaç", "Atakent", "Güzelyalı", "Mevlana"] },
  { city: "İstanbul", district: "Kadıköy", hoods: ["Moda", "Fenerbahçe", "Osmanağa", "Caferağa"] },
  { city: "Ankara", district: "Çankaya", hoods: ["Gaziosmanpaşa", "Ayrancı", "Bahçelievler", "Kavaklıdere"] },
  { city: "İzmir", district: "Karşıyaka", hoods: ["Bostanlı", "Mavişehir", "Alaybey", "Donanmacı"] },
  { city: "Antalya", district: "Konyaaltı", hoods: ["Altınkum", "Liman", "Hurma", "Akkuyu"] },
];

const ROOM_CHOICES = ["1+1", "2+1", "3+1", "4+1"];
const HEAT_CHOICES = ["Doğalgaz", "Yerden Isıtma", "Merkezi Sistem"];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const bool = (p = 0.5) => Math.random() < p;

export default function SeedMega() {
  const { currentUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);
  const pushLog = (t) => setLog((prev) => [t, ...prev]);

  const [counts, setCounts] = useState({
    // şehir başına kaç kayıt eklensin?
    minPerCity: 3,
    maxPerCity: 5,
  });

  const ownerId = useMemo(() => currentUser?.uid || currentUser?.id || null, [currentUser]);

  const makeBase = ({ city, district, neighborhood, type, listingStatus }) => {
    const images = IMAGES[type] || IMAGES.Daire;
    const imageUrl = images[0];

    // Fiyat/sqm tip ve durumuna göre
    let squareMeters = 0;
    let price = 0;

    if (type === "Daire") {
      squareMeters = randInt(65, 180);
      price =
        listingStatus === "Satılık"
          ? randInt(1_500_000, 12_000_000)
          : randInt(10_000, 65_000);
    } else if (type === "Villa") {
      squareMeters = randInt(160, 600);
      price =
        listingStatus === "Satılık"
          ? randInt(8_000_000, 45_000_000)
          : randInt(40_000, 250_000);
    } else if (type === "Arsa") {
      // arsa için squareMeters arazi m²’yi temsil eder
      squareMeters = randInt(200, 3000);
      price =
        listingStatus === "Satılık"
          ? randInt(1_000_000, 30_000_000)
          : randInt(10_000, 60_000); // kiralık arsa nadir; demo için koyduk
    }

    const title = `${district} ${neighborhood || ""} ${listingStatus} ${type}`.replace(/\s+/g, " ").trim();

    const base = {
      title,
      description:
        "Ulaşımı rahat, bakımlı ve avantajlı konumda. Detaylı bilgi için lütfen iletişime geçin.",
      city,
      district,
      neighborhood: neighborhood || null,

      propertyType: type,           // "Daire" | "Villa" | "Arsa"
      listingStatus,                // "Satılık" | "Kiralık"
      roomCount: type === "Arsa" ? "Diğer" : rand(ROOM_CHOICES),
      squareMeters,
      price,

      furnished: type !== "Arsa" ? bool(0.5) : false,
      heatingType: type !== "Arsa" ? rand(HEAT_CHOICES) : "Yok",
      parking: bool(0.6),
      tradeable: type === "Arsa" ? bool(0.3) : false,
      deedStatus: type === "Arsa" ? rand(["Arsa", "Tarla"]) : "Kat Mülkiyeti",

      address: `${district}, ${city}`,
      coordinates: null,
      yearBuilt: type === "Arsa" ? null : randInt(1998, 2024),

      images,
      imageUrl,

      isPublished: true,
      ownerId,

      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    return base;
  };

  const seedCity = async ({ city, district, hoods }) => {
    // Bu şehir için 3–5 arası kayıt
    const count = randInt(counts.minPerCity, counts.maxPerCity);
    const col = collection(db, "talepifyproje");

    const jobs = [];
    for (let i = 0; i < count; i++) {
      const type = rand(["Daire", "Villa", "Arsa"]);
      const listingStatus = rand(["Satılık", "Kiralık"]);
      const hood = hoods?.length ? rand(hoods) : null;

      const docData = makeBase({ city, district, neighborhood: hood, type, listingStatus });
      jobs.push(
        addDoc(col, docData)
          .then((ref) => pushLog(`+ ${city}/${district} ${type} (${listingStatus}) → ${ref.id}`))
          .catch((e) => pushLog(`⚠ ${city}/${district} hata: ${e?.message || e}`))
      );
    }

    await Promise.all(jobs);
  };

  const seedAll = async () => {
    setBusy(true);
    setLog([]);
    try {
      // Şehirleri sırayla seed et
      for (const c of CITIES) {
        await seedCity(c);
      }
      pushLog("✅ Tüm şehirler için seed işlemi tamamlandı.");
    } catch (e) {
      pushLog("❌ Genel hata: " + (e?.message || String(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 780, margin: "40px auto" }}>
      <h2 style={{ marginBottom: 12 }}>Çok Şehirli Demo Portföy Yükleyici</h2>
      <p style={{ color: "#666", marginBottom: 16 }}>
        Her şehir için <strong>{counts.minPerCity}–{counts.maxPerCity}</strong> adet karışık tipte (Daire, Villa, Arsa) ve Satılık/Kiralık portföy ekler.
      </p>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(160px, 1fr))",
        gap: 12,
        marginBottom: 16
      }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span>Şehir başına minimum adet</span>
          <input
            type="number"
            min={1}
            max={20}
            value={counts.minPerCity}
            onChange={(e) => setCounts((p) => ({ ...p, minPerCity: Number(e.target.value || 0) }))}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span>Şehir başına maksimum adet</span>
          <input
            type="number"
            min={1}
            max={50}
            value={counts.maxPerCity}
            onChange={(e) => setCounts((p) => ({ ...p, maxPerCity: Number(e.target.value || 0) }))}
          />
        </label>
      </div>

      <button
        className="auth-button"
        onClick={seedAll}
        disabled={busy}
        style={{ minWidth: 260 }}
      >
        {busy ? "Yükleniyor…" : "Şehirleri Seed Et"}
      </button>

      <div style={{ marginTop: 24 }}>
        {log.map((l, i) => (
          <div key={i} style={{ fontFamily: "monospace", marginBottom: 6 }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
