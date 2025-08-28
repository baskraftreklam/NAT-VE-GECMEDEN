import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { findMatches } from '../utils/matchingLogic';
import PortfolioCard from '../components/PortfolioCard';

import {
  FaChevronDown, FaPhoneAlt, FaMapMarkerAlt, FaTag, FaBed,
  FaUserCircle, FaBuilding, FaRulerCombined, FaStickyNote, FaChevronUp, FaInfoCircle
} from 'react-icons/fa';

import './DemandPool.css';   // 🔹 Modal için dp-* sınıfları burada
import './RequestList.css'; // 🔹 Var olan stiller

const currency = (n) => new Intl.NumberFormat('tr-TR').format(Number(n || 0));

/* ===== yardımcı: createdAt farklı tiplere karşı güvenli formatlama ===== */
const toMoment = (createdAt) => {
  // moment import'u bu dosyada yok; string gösterimi yeterli
  try {
    if (!createdAt) return '-';
    if (typeof createdAt === 'string') return createdAt;
    if (typeof createdAt === 'number') return new Date(createdAt).toLocaleString('tr-TR');
    if (createdAt instanceof Date) return createdAt.toLocaleString('tr-TR');
    if (createdAt?.seconds) return new Date(createdAt.seconds * 1000).toLocaleString('tr-TR');
    return String(createdAt);
  } catch {
    return '-';
  }
};

/* === Modal satırı (stil dp-*) === */
const Pretty = ({ label, value }) => (
  <div className="dp-pretty-row">
    <div className="dp-pretty-label">{label}</div>
    <div className="dp-pretty-value">{value ?? '-'}</div>
  </div>
);

/* === Kart Bileşeni (tasarıma dokunmadan) === */
const MyRequestCard = ({ request, allProperties, onUpdateRequestStatus }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [showDetails, setShowDetails] = useState(false); // 🔹 yeni: modal kontrolü

  const matchingProperties = useMemo(
    () => findMatches(request, allProperties),
    [request, allProperties]
  );

  const statusOptions = ["Yeni", "İşlemde", "Sonuçlandı", "İptal"];
  const statusClass = `status-${(request.status || '').toLowerCase()}`;

  // fallback’ler
  const propType = request.propertyType || request.listingStatus || '-';
  const maxBudget = (request.maxBudget ?? (Array.isArray(request.budget) ? request.budget[1] : 0)) || 0;
  const minSq = request.minSqMeters ?? (Array.isArray(request.squareMeters) ? request.squareMeters[0] : '?');
  const maxSq = request.maxSqMeters ?? (Array.isArray(request.squareMeters) ? request.squareMeters[1] : '?');

  const requestedNeighborhoods = (() => {
    const locs = Array.isArray(request.locations) && request.locations.length > 0
      ? request.locations
      : [request.neighborhood1, request.neighborhood2, request.neighborhood3, request.neighborhood4].filter(Boolean);
    return locs.length ? locs.join(', ') : 'Belirtilmemiş';
  })();

  const createdStr = toMoment(request.createdAt);

  const handleStatusUpdate = (newStatus) => {
    onUpdateRequestStatus(request.id, newStatus);
    setIsEditingStatus(false);
  };

  return (
    <div className="request-card">
      {/* header — TASARIMA DOKUNMADIM */}
      <div className="request-card-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="agent-info" style={{ cursor: 'pointer' }}>
          <div className="agent-picture" style={{
            display:'flex', alignItems:'center', justifyContent:'center',
            background:'#E9ECEF', color:'#2d3748', borderRadius:'50%',
            width:48, height:48
          }}>
            <FaUserCircle size={28} />
          </div>
          <div>
            <h3 className="agent-name">{request.clientName || 'İsimsiz Müşteri'}</h3>
            <div className="agent-contact-info">
              <span><FaPhoneAlt /> {request.clientPhone || '-'}</span>
              <span><FaMapMarkerAlt /> {requestedNeighborhoods}</span>
            </div>
          </div>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:8 }} onClick={(e) => e.stopPropagation()}>
          <div className="listing-status-badge">{propType}</div>

          <div className="status-container">
            <div
              className={`status-badge ${statusClass}`}
              onClick={() => setIsEditingStatus(!isEditingStatus)}
              title="Durumu değiştir"
            >
              {request.status} <FaChevronDown size={10} style={{ marginLeft: 5 }}/>
            </div>
            {isEditingStatus && (
              <div className="status-options">
                {statusOptions.map(opt => (
                  <button key={opt} onClick={() => handleStatusUpdate(opt)}>{opt}</button>
                ))}
              </div>
            )}
          </div>

          {/* 🔹 Talep Detayları butonu (tasarımdaki buton stiliyle aynı sınıf) */}
          <button
            className="view-matches-btn"
            onClick={() => setShowDetails(true)}
            title="Talep Detayları"
          >
            <FaInfoCircle style={{ marginRight: 6 }} /> Talep Detayları
          </button>

          {/* mevcut expand düğmesi (görünümü değiştirmedim) */}
          <button className="view-matches-btn" style={{ padding: '8px 10px' }}>
            {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
          </button>
        </div>
      </div>

      {/* detay grid — TASARIMA DOKUNMADIM */}
      <div className="request-details-grid extended">
        <div className="request-detail-item">
          <strong><FaTag /> Bütçe:</strong>
          <span>En Fazla {currency(maxBudget)} ₺</span>
        </div>
        <div className="request-detail-item">
          <strong><FaRulerCombined /> Metrekare:</strong>
          <span>{minSq} - {maxSq} m²</span>
        </div>
        {request.roomCount && (
          <div className="request-detail-item">
            <strong><FaBed/> Oda:</strong>
            <span>{request.roomCount}</span>
          </div>
        )}
        {requestedNeighborhoods && (
          <div className="request-detail-item">
            <strong><FaMapMarkerAlt /> Tercih:</strong>
            <span>{requestedNeighborhoods}</span>
          </div>
        )}
        {request.notes && (
          <div className="request-detail-item">
            <strong><FaStickyNote /> Not:</strong>
            <span>{request.notes}</span>
          </div>
        )}
      </div>

      {/* eşleşen portföyler — TASARIMA DOKUNMADIM */}
      <div className="matching-section">
        <span className="match-count my-matches">
          {matchingProperties.length} Eşleşen Portföyünüz Bulundu
        </span>
        <button onClick={() => setIsExpanded(!isExpanded)} className="view-matches-btn">
          {isExpanded ? 'Gizle' : 'Portföyleri Gör'}
        </button>
      </div>

      <div className={`matches-container ${isExpanded ? 'expanded' : ''}`}>
        <div className="matches-grid">
          {matchingProperties.length > 0 ? (
            matchingProperties.map(property => (
              <PortfolioCard key={property.id} property={property} />
            ))
          ) : null}
        </div>
      </div>

      {/* ===== Talep Detayları MODAL (DemandPool ile aynı dp-* sınıfları) ===== */}
      {showDetails && (
        <div className="dp-backdrop" onClick={() => setShowDetails(false)}>
          <div className="dp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dp-modal__header">
              <h3>Talep Detayları</h3>
              <button className="dp-modal__close" onClick={() => setShowDetails(false)}>×</button>
            </div>

            <div className="dp-modal__content">
              <div className="dp-modal__grid">
                <Pretty label="Müşteri Adı" value={request.clientName || request.name || '-'} />
                <Pretty label="Telefon" value={request.clientPhone || request.phone || '-'} />
                <Pretty label="İşlem Türü" value={propType} />
                <Pretty label="Bütçe (max)" value={`${currency(maxBudget)} ₺`} />
                <Pretty label="Metrekare" value={`${minSq} - ${maxSq} m²`} />
                {request.roomCount ? <Pretty label="Oda Sayısı" value={request.roomCount} /> : null}
                <Pretty label="Tercih Edilen Mahalleler" value={requestedNeighborhoods} />
                {Array.isArray(request.buildingAge) ? (
                  <Pretty label="Bina Yaşı" value={`${request.buildingAge[0]} - ${request.buildingAge[1]}`} />
                ) : null}
                {Array.isArray(request.floor) ? (
                  <Pretty label="Kat Aralığı" value={`${request.floor[0]} - ${request.floor[1]}`} />
                ) : null}
                <Pretty label="Havuzda Yayın" value={request.publishToPool ? 'Evet' : 'Hayır'} />
                <Pretty label="Durum" value={request.status || '-'} />
                <Pretty label="Oluşturulma" value={createdStr} />
              </div>
            </div>

            <div className="dp-modal__actions">
              <button className="view-matches-btn dp-btn-secondary" onClick={() => setShowDetails(false)}>
                Kapat
              </button>
              {/* 🔹 Düzenle: var olan “talep ekleme” sayfasına query ile yönlendirme */}
              <a
                className="view-matches-btn"
                style={{ background: 'var(--primary-hover-color)' }}
                href={`/talep-et?edit=${encodeURIComponent(request.id || '')}`}
                onClick={() => setShowDetails(false)}
              >
                Düzenle
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* === Ana Sayfa (Taleplerim) — HİÇBİR TASARIMI DEĞİŞTİRMEDİM === */
function RequestList({ requests, properties, onUpdateRequestStatus }) {
  const { currentUser } = useAuth();

  const { myRequests, activeRequests, completedRequests } = useMemo(() => {
    if (!requests || !currentUser) {
      return { myRequests: [], activeRequests: [], completedRequests: [] };
    }
    const mine = requests.filter(req => (req.agentId === (currentUser.uid || currentUser.id)));
    const active = mine.filter(req => req.status === 'Yeni' || req.status === 'İşlemde');
    const completed = mine.filter(req => req.status === 'Sonuçlandı' || req.status === 'İptal');
    return { myRequests: mine, activeRequests: active, completedRequests: completed };
  }, [requests, currentUser]);

  if (myRequests.length === 0) {
    return (
      <div className="no-requests-container">
        <h2>Müşteri Taleplerim</h2>
        <p>Henüz oluşturulmuş bir müşteri talebiniz bulunmuyor.</p>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <Link to="/talep-et" className="create-request-button">İlk Talebini Oluştur</Link>
          <Link to="/talep-havuzu" className="create-request-button" style={{ background:'#6c757d' }}>
            Talep Havuzu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="request-list-page">
      <div className="page-header">
        <h1>Müşteri Taleplerim</h1>
        <div style={{ display:'flex', gap:10 }}>
          <Link to="/talep-et" className="create-request-button">Yeni Talep Ekle +</Link>
          <Link to="/talep-havuzu" className="create-request-button" style={{ background:'#6c757d' }}>
            Talep Havuzu
          </Link>
        </div>
      </div>

      <div className="request-section">
        <h2>Aktif Talepler ({activeRequests.length})</h2>
        {activeRequests.length > 0 ? (
          activeRequests.map(request => (
            <MyRequestCard
              key={request.id}
              request={request}
              allProperties={properties}
              onUpdateRequestStatus={onUpdateRequestStatus}
            />
          ))
        ) : (
          <p>Aktif bir talebiniz bulunmuyor.</p>
        )}
      </div>

      <div className="request-section">
        <h2>Tamamlanmış Talepler ({completedRequests.length})</h2>
        {completedRequests.length > 0 ? (
          completedRequests.map(request => (
            <MyRequestCard
              key={request.id}
              request={request}
              allProperties={properties}
              onUpdateRequestStatus={onUpdateRequestStatus}
            />
          ))
        ) : (
          <p>Tamamlanmış bir talebiniz bulunmuyor.</p>
        )}
      </div>
    </div>
  );
}

export default RequestList;
