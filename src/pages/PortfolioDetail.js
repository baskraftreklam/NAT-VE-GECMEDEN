// src/pages/PortfolioDetail.jsx
import React, { useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import ReactPlayer from 'react-player/lazy';
import DisplayMap from '../components/DisplayMap';
import { useAuth } from '../context/AuthContext';
import { 
  FaMapMarkerAlt, FaBuilding, FaBed, FaRulerCombined, FaCalendarAlt, FaStream, FaBath, 
  FaFire, FaCheckCircle, FaTimesCircle, FaCar, FaExchangeAlt, FaHome, FaShareAlt, FaLink, 
  FaWhatsapp, FaUserPlus, FaInstagram, FaFacebook, FaYoutube, FaTruckLoading, 
  FaUtensils, FaFileContract, FaMoneyBillWave, FaCreditCard
} from 'react-icons/fa';
import './PortfolioDetail.css';

/* --- yardımcılar --- */
const digits = (s='') => String(s).replace(/\D+/g, '');
const whatsappify = (phone) => {
  const d = digits(phone || '');
  if (!d) return '';
  if (d.startsWith('90') && d.length === 12) return d;
  if (d.startsWith('0') && d.length === 11) return `9${d}`;
  if (d.length === 10) return `90${d}`;
  return d;
};

const AgentCard = ({ owner }) => {
  if (!owner) return null;
  const whatsappPhone = whatsappify(owner.phone);

  return (
    <div className="agent-info-card">
      <h4>Portföy Danışmanı</h4>
      <img 
        src={owner.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(owner.name || 'Danışman')}`}
        alt={owner.name || 'Danışman'}
        className="agent-avatar"
      />
      <h3 className="agent-name">{owner.name}</h3>
      <p className="agent-office">{owner.officeName}</p>
      <div className="agent-social-icons">
        {owner.socialInstagram && <a href={owner.socialInstagram} target="_blank" rel="noopener noreferrer"><FaInstagram /></a>}
        {owner.socialFacebook &&  <a href={owner.socialFacebook}  target="_blank" rel="noopener noreferrer"><FaFacebook /></a>}
        {owner.socialYoutube &&   <a href={owner.socialYoutube}   target="_blank" rel="noopener noreferrer"><FaYoutube /></a>}
      </div>
      <div className="agent-contact-buttons">
        <a href={`https://wa.me/${whatsappPhone}`} className="whatsapp-button" target="_blank" rel="noopener noreferrer">
          <FaWhatsapp /> WhatsApp
        </a>
        <a href={`tel:${owner.phone || ''}`} className="add-to-contacts-button">
          <FaUserPlus /> Rehbere Ekle
        </a>
      </div>
    </div>
  );
};

function PortfolioDetail({ properties, users }) {
  const { id } = useParams();
  const { isAdmin, currentUser } = useAuth();

  const property = properties.find(p => String(p.id) === String(id));

  // 👇 Danışman kartı için HER ZAMAN portföy sahibini çöz:
  const ownerUser = useMemo(() => {
    if (!property) return null;

    // 1) users listesinden ownerId eşleştir
    let u = null;
    if (users && users.length) {
      u = users.find(x => String(x.id) === String(property.ownerId)) || null;
    }

    // 2) users’ta yoksa ama oturum sahibi bu ilan sahibi ise onu kullan
    if (!u && currentUser && String(currentUser.uid || currentUser.id) === String(property.ownerId)) {
      u = currentUser;
    }

    // 3) hâlâ yoksa property içindeki alanlardan minimal bir obje oluştur (fallback)
    if (!u) {
      u = {
        id: property.ownerId,
        name: property.ownerName || 'Portföy Sahibi',
        phone: property.ownerPhone || '',
        officeName: property.ownerOffice || '',
        profilePicture: property.ownerPicture || '',
        socialInstagram: property.ownerInstagram || '',
        socialFacebook: property.ownerFacebook || '',
        socialYoutube: property.ownerYoutube || '',
      };
    }
    return u;
  }, [property, users, currentUser]);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);

  if (!property) {
    return <div className="detail-container">Portföy bulunamadı veya yüklenemedi.</div>;
  }

  const isOwner = currentUser && String(currentUser.uid || currentUser.id) === String(property.ownerId);
  const canSeePrivate = isAdmin || isOwner;

  const formatPrice = (price) => {
    if (!price && price !== 0) return "-";
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 0 }).format(price);
  };

  // Paylaşım linki (istersen ref’i koruyabilirsin; kartı artık etkilemiyor)
  const generateShareUrl = () => {
    const baseUrl = window.location.origin + window.location.pathname;
    return currentUser ? `${baseUrl}?ref=${currentUser.id}` : baseUrl;
  };
  
  const handleCopyLink = () => {
    const urlToCopy = generateShareUrl();
    navigator.clipboard.writeText(urlToCopy);
    alert('Kişisel paylaşım linkiniz kopyalandı!');
    setShareMenuOpen(false);
  };
  
  const handleShareWhatsApp = () => {
    const urlToShare = generateShareUrl();
    const text = encodeURIComponent(`Bu ilana göz atın: ${property.title} - ${urlToShare}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    setShareMenuOpen(false);
  };

  const openLightbox = (index) => { setLightboxIndex(index); setLightboxOpen(true); };
  const goToPrevious = () =>
    setActiveImageIndex(prev => (prev === 0 ? (property.images?.length || 1) - 1 : prev - 1));
  const goToNext = () =>
    setActiveImageIndex(prev => (prev === (property.images?.length || 1) - 1 ? 0 : prev + 1));

  const FeatureDisplay = ({ label, value, icon }) => (
    <div className="feature-item">
      <strong>{icon} {label}:</strong>
      <span className={value ? 'feature-yes' : 'feature-no'}>
        {value ? <FaCheckCircle/> : <FaTimesCircle/>} {value ? 'Var' : 'Yok'}
      </span>
    </div>
  );

  return (
    <>
      <div className="detail-container">
        <div className="detail-header">
          <div className="header-title-address">
            <h1>{property.title}</h1>
            <p className="address">
              <FaMapMarkerAlt />
              {property.neighborhood}, {property.city || 'Atakum'}
            </p>
          </div>

          <div className="header-actions">
            <div className="price">{formatPrice(property.price)}</div>
            <div className="status-and-share">
              {property.listingStatus && (
                <div className={`header-status-badge ${String(property.listingStatus).toLowerCase()}`}>
                  {property.listingStatus}
                </div>
              )}
              <div className="share-button-container">
                <button onClick={() => setShareMenuOpen(!shareMenuOpen)} className="share-button">
                  <FaShareAlt /> Paylaş
                </button>
                {shareMenuOpen && (
                  <div className="share-options">
                    <button onClick={handleShareWhatsApp} className="share-option"><FaWhatsapp /> WhatsApp</button>
                    <button onClick={handleCopyLink} className="share-option"><FaLink /> Bağlantıyı Kopyala</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {property.images && property.images.length > 0 && (
          <div className="image-gallery-container">
            <div className="main-image-wrapper">
              <button className="arrow-button left" onClick={goToPrevious}>‹</button>
              <img
                src={property.images[activeImageIndex]}
                alt={`${property.title} - Ana Resim ${activeImageIndex + 1}`}
                onClick={() => openLightbox(activeImageIndex)}
              />
              <button className="arrow-button right" onClick={goToNext}>›</button>
            </div>
            <div className="thumbnail-strip">
              {property.images.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`Thumbnail ${index + 1}`}
                  className={`thumbnail ${index === activeImageIndex ? 'active' : ''}`}
                  onClick={() => setActiveImageIndex(index)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="detail-content-grid">
          <div className="main-content">
            {property.videoUrl && (
              <div className="media-wrapper">
                <h4>Tanıtım Videosu</h4>
                <div className="video-player-container">
                  <ReactPlayer
                    url={property.videoUrl}
                    width="100%"
                    height="100%"
                    controls={true}
                    light={(property.images && property.images.length > 0) ? property.images[0] : true}
                  />
                </div>
              </div>
            )}

            <h3>İlan Detayları</h3>
            <div className="details-grid">
              <div className="detail-item"><strong><FaBuilding /> Portföy Tipi:</strong><span>{property.propertyType}</span></div>
              <div className="detail-item"><strong><FaBed /> Oda Sayısı:</strong><span>{property.roomCount}</span></div>
              <div className="detail-item"><strong><FaRulerCombined /> Net m²:</strong><span>{property.squareMeters} m²</span></div>
              <div className="detail-item"><strong><FaRulerCombined /> Brüt m²:</strong><span>{property.brutSquareMeters || '-'} m²</span></div>
              <div className="detail-item"><strong><FaCalendarAlt /> Bina Yaşı:</strong><span>{property.buildingAge}</span></div>
              <div className="detail-item"><strong><FaStream /> Bulunduğu Kat:</strong><span>{property.floor}</span></div>
              <div className="detail-item"><strong><FaStream /> Toplam Kat:</strong><span>{property.totalFloors}</span></div>
              <div className="detail-item"><strong><FaBath /> Banyo Sayısı:</strong><span>{property.bathroomCount}</span></div>
              <div className="detail-item"><strong><FaFire /> Isıtma Tipi:</strong><span>{property.heatingType}</span></div>
              <div className="detail-item"><strong><FaTruckLoading /> Kullanım Durumu:</strong><span>{property.occupancyStatus}</span></div>
              <div className="detail-item"><strong><FaUtensils /> Mutfak Tipi:</strong><span>{property.kitchenType}</span></div>
              <div className="detail-item"><strong><FaFileContract /> Tapu Durumu:</strong><span>{property.deedStatus}</span></div>
              <div className="detail-item"><strong><FaMoneyBillWave /> Aidat:</strong><span>{formatPrice(property.dues)}</span></div>
              <div className="detail-item"><strong><FaMoneyBillWave /> Depozito:</strong><span>{formatPrice(property.deposit)}</span></div>
              <div className="detail-item"><strong><FaCreditCard /> Kredi Limiti:</strong><span>{formatPrice(property.loanAmount)}</span></div>
            </div>

            <h3>Ek Özellikler</h3>
            <div className="features-grid">
              <FeatureDisplay label="Eşyalı" value={property.furnished} icon={<FaHome />} />
              <FeatureDisplay label="Ebeveyn Banyosu" value={property.ensuiteBathroom} icon={<FaBath />} />
              <FeatureDisplay label="Takas" value={property.tradeable} icon={<FaExchangeAlt />} />
              <FeatureDisplay label="Otopark" value={property.parking} icon={<FaCar />} />
            </div>

            {property.features && (
              <div className="features">
                <h3>Açıklama ve Özellikler</h3>
                <p>{property.features}</p>
              </div>
            )}
          </div>

          <div className="sidebar-content">
            <div className="agent-card-wrapper">
              {/* 👇 Her zaman portföy SAHİBİ gösterilir */}
              <AgentCard owner={ownerUser} />
            </div>

            {property.location && (
              <div className="media-wrapper">
                <h4>Konum</h4>
                <div className="map-container">
                  <DisplayMap position={property.location} />
                </div>
              </div>
            )}

            {canSeePrivate && (
              <div className="admin-info-box">
                <h3>Admin Özel Bilgileri</h3>
                <p><strong>Sahip Adı:</strong> {property.ownerName || (ownerUser?.name || '-')}</p>
                <p><strong>Sahip Telefon:</strong> {property.ownerPhone || (ownerUser?.phone || '-')}</p>
                <p><strong>Kapı Şifresi:</strong> {property.doorCode || '-'}</p>
                {property.privateNote && (
                  <div className="private-note-section">
                    <strong>Özel Not:</strong>
                    <p className="private-note-content">{property.privateNote}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        slides={property.images ? property.images.map(src => ({ src })) : []}
        index={lightboxIndex}
      />
    </>
  );
}

export default PortfolioDetail;
