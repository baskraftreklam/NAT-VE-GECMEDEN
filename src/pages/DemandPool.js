import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { findMatches } from '../utils/matchingLogic';
import PortfolioCard from '../components/PortfolioCard';
import {
  FaPhone, FaBuilding, FaMapMarkerAlt, FaCompressArrowsAlt,
  FaRegBuilding, FaRegClone, FaTag, FaBed, FaInfoCircle
} from 'react-icons/fa';
import moment from 'moment';
import 'moment/locale/tr';
import './DemandPool.css';

moment.locale('tr');

/** createdAt farklı tiplerde gelebilir: number(Date.now), Date, Firestore Timestamp, string */
const toMoment = (createdAt) => {
  if (!createdAt) return moment.invalid();
  if (typeof createdAt === 'number') return moment(createdAt);
  if (createdAt instanceof Date) return moment(createdAt);
  if (createdAt?.seconds) return moment(createdAt.seconds * 1000);
  return moment(createdAt);
};

const Pretty = ({ label, value }) => (
  <div className="dp-pretty-row">
    <div className="dp-pretty-label">{label}</div>
    <div className="dp-pretty-value">{value ?? '-'}</div>
  </div>
);

/* === Havuz kartı === */
const PoolRequestCard = ({ request, myProperties }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const myMatches = findMatches(request, myProperties);

  const requestedNeighborhoods = (() => {
    const locs = Array.isArray(request.locations) && request.locations.length > 0
      ? request.locations
      : [request.neighborhood1, request.neighborhood2, request.neighborhood3, request.neighborhood4].filter(Boolean);
    return locs.length ? locs.join(', ') : 'Belirtilmemiş';
  })();

  const maxBudget = (request.maxBudget ?? (Array.isArray(request.budget) ? request.budget[1] : 0)) || 0;
  const minSq = request.minSqMeters ?? (Array.isArray(request.squareMeters) ? request.squareMeters[0] : '?');
  const maxSq = request.maxSqMeters ?? (Array.isArray(request.squareMeters) ? request.squareMeters[1] : '?');
  const propType = request.propertyType || request.listingStatus || '-';
  const created = toMoment(request.createdAt);
  const createdStr = created.isValid() ? created.format('LLL') : '-';

  return (
    <div className="request-card">
      <div className="request-card-header">
        <div className="agent-info">
          <img
            src={request.agentPicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(request.agentName || 'Danışman')}&background=E9ECEF&color=2d3748`}
            alt={request.agentName || 'Danışman'}
            className="agent-picture"
          />
          <div>
            <h3 className="agent-name">{request.agentName || 'Danışman'}</h3>
            <div className="agent-contact-info">
              <span><FaPhone /> {request.agentPhone || 'Belirtilmemiş'}</span>
              <span><FaBuilding /> {request.agentOfficeName || 'Ofis Belirtilmemiş'}</span>
            </div>
          </div>
        </div>
        <div className="listing-status-badge">{propType}</div>
      </div>

      <div className="request-details-grid extended">
        <div className="request-detail-item">
          <strong><FaTag /> Bütçe Aralığı:</strong>
          <span>En Fazla {new Intl.NumberFormat('tr-TR').format(maxBudget)} ₺</span>
        </div>
        <div className="request-detail-item">
          <strong><FaCompressArrowsAlt /> Metrekare:</strong>
          <span>{minSq} - {maxSq} m²</span>
        </div>
        {request.roomCount && (
          <div className="request-detail-item">
            <strong><FaBed /> Oda Sayısı:</strong>
            <span>{request.roomCount}</span>
          </div>
        )}
        {requestedNeighborhoods && (
          <div className="request-detail-item">
            <strong><FaMapMarkerAlt /> Tercih Edilen Mahalleler:</strong>
            <span>{requestedNeighborhoods}</span>
          </div>
        )}
        {request.buildingAge && (
          <div className="request-detail-item">
            <strong><FaRegBuilding /> Bina Yaşı:</strong>
            <span>...</span>
          </div>
        )}
        {request.floor && (
          <div className="request-detail-item">
            <strong><FaRegClone /> Kat Aralığı:</strong>
            <span>...</span>
          </div>
        )}
      </div>

      <div className="matching-section" style={{ flexWrap: 'wrap', gap: 8 }}>
        <span className="match-count my-matches">
          {myMatches.length} Eşleşen Portföyünüz Bulundu
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setIsExpanded(!isExpanded)} className="view-matches-btn">
            {isExpanded ? 'Gizle' : 'Portföyleri Gör'}
          </button>
          <button onClick={() => setShowDetails(true)} className="view-matches-btn">
            <FaInfoCircle style={{ marginRight: 6 }} /> Talep Detayları
          </button>
        </div>
      </div>

      <div className={`matches-container ${isExpanded ? 'expanded' : ''}`}>
        <div className="matches-grid">
          {myMatches.length > 0 ? (
            myMatches.map(property => (
              <PortfolioCard key={property.id} property={property} />
            ))
          ) : null}
        </div>
      </div>

      {/* Talep Detayları — sayfa stiline uyan modal */}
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
                <Pretty label="Bütçe (max)" value={new Intl.NumberFormat('tr-TR').format(maxBudget) + ' ₺'} />
                <Pretty label="Metrekare" value={`${minSq} - ${maxSq} m²`} />
                {request.roomCount ? <Pretty label="Oda Sayısı" value={request.roomCount} /> : null}
                <Pretty label="Tercih Edilen Mahalleler" value={requestedNeighborhoods} />
                {Array.isArray(request.buildingAge) ? <Pretty label="Bina Yaşı" value={`${request.buildingAge[0]} - ${request.buildingAge[1]}`} /> : null}
                {Array.isArray(request.floor) ? <Pretty label="Kat Aralığı" value={`${request.floor[0]} - ${request.floor[1]}`} /> : null}
                <Pretty label="Havuzda Yayın" value={request.publishToPool ? 'Evet' : 'Hayır'} />
                <Pretty label="Durum" value={request.status || '-'} />
                <Pretty label="Oluşturulma" value={createdStr} />
              </div>
            </div>

            <div className="dp-modal__actions">
              <button className="view-matches-btn dp-btn-secondary" onClick={() => setShowDetails(false)}>
                Kapat
              </button>
              {/* İstersen burada bir "Düzenle" linki ekleyebiliriz */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* === Ana Havuz sayfası === */
function DemandPool({ requests, properties }) {
  const { currentUser } = useAuth();
  const myId = String(currentUser?.uid || currentUser?.id || '');

  const { myProperties, poolRequests } = useMemo(() => {
    if (!requests || !properties || !myId) {
      return { myProperties: [], poolRequests: [] };
    }

    const mine = properties.filter(p => String(p.ownerId || '') === myId);
    const pool = requests.filter(req => req.publishToPool === true);

    return { myProperties: mine, poolRequests: pool };
  }, [requests, properties, myId]);

  const categorizedRequests = useMemo(() => {
    const today = [], thisWeek = [], older = [];
    poolRequests.forEach(request => {
      const d = toMoment(request.createdAt);
      if (!d.isValid()) return;

      if (d.isSame(moment(), 'day')) today.push(request);
      else if (d.isSame(moment(), 'week')) thisWeek.push(request);
      else older.push(request);
    });
    return { today, thisWeek, older };
  }, [poolRequests]);

  const hasAny =
    categorizedRequests.today.length > 0 ||
    categorizedRequests.thisWeek.length > 0 ||
    categorizedRequests.older.length > 0;

  if (!hasAny) {
    return (
      <div className="no-requests">
        Portföylerinizle eşleşen ve havuzda yayınlanan bir müşteri talebi bulunmuyor.
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: 20 }}>Müşteri Talep Havuzu</h1>
      <div className="demand-pool-container">
        {categorizedRequests.today.length > 0 && (
          <section className="demand-group">
            <h2 className="demand-group-title">Bugün Eklenen Talepler</h2>
            {categorizedRequests.today.map(request => (
              <PoolRequestCard key={request.id} request={request} myProperties={myProperties} />
            ))}
          </section>
        )}

        {categorizedRequests.thisWeek.length > 0 && (
          <section className="demand-group">
            <h2 className="demand-group-title">Bu Hafta Eklenen Talepler</h2>
            {categorizedRequests.thisWeek.map(request => (
              <PoolRequestCard key={request.id} request={request} myProperties={myProperties} />
            ))}
          </section>
        )}

        {categorizedRequests.older.length > 0 && (
          <section className="demand-group">
            <h2 className="demand-group-title">Daha Eski Talepler</h2>
            {categorizedRequests.older.map(request => (
              <PoolRequestCard key={request.id} request={request} myProperties={myProperties} />
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

export default DemandPool;
