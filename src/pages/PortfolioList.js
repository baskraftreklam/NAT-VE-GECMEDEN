// src/pages/PortfolioList.jsx
import React, { useState, useMemo, useEffect } from 'react';
import PortfolioCard from '../components/PortfolioCard';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { useAuth } from '../context/AuthContext';
import { turkishCities } from '../data/cities';
import { FaCity, FaHome, FaTag, FaRulerCombined, FaMapMarkedAlt, FaBed, FaFire, FaChair, FaExchangeAlt, FaCar, FaSearch, FaFileContract } from 'react-icons/fa';
import './PortfolioList.css';

const ChevronLeftIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
);
const ChevronRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
);

const atakumNeighborhoods = [
  "Aksu","Alanlı","Atakent","Balaç","Beypınar","Büyükkolpınar","Cumhuriyet","Çamlıyazı","Çatalçam","Denizevleri","Elmaçukuru","Erikli","Esenevler","Güzelyalı","İncesu","İstiklal","Karakavuk","Kamalı","Kesilli","Körfez","Küçükkolpınar","Mevlana","Mimar Sinan","Taflan","Yeni Mahalle","Yeşiltepe"
].sort();

function PortfolioList({ properties, onDeletePortfolio }) {
  const { currentUser } = useAuth();
  const [isFiltersOpen, setIsFiltersOpen] = useState(window.innerWidth > 992);
  const [gridKey, setGridKey] = useState(0);
  const [hasFiltered, setHasFiltered] = useState(false);

  // numerik alanlar
  const normalized = useMemo(() => {
    return (properties || []).map(p => ({
      ...p,
      priceNum: Number(p.price ?? 0) || 0,
      sqmNum: Number(p.squareMeters ?? p.squaremeters ?? 0) || 0,
    }));
  }, [properties]);

  const maxPrice = useMemo(() => {
    if (!normalized.length) return 10_000_000;
    return Math.max(...normalized.map(p => p.priceNum || 0), 1_000_000);
  }, [normalized]);

  const maxSquareMeters = useMemo(() => {
    if (!normalized.length) return 500;
    return Math.max(...normalized.map(p => p.sqmNum || 0), 200);
  }, [normalized]);

  // 🔹 başlangıç şehirini profilden çek
  const initialFilters = useMemo(() => ({
    city: currentUser?.city || 'Tümü',
    listingStatus: 'Tümü',
    propertyType: 'Tümü',
    neighborhood: '',
    roomCount: '',
    priceRange: [0, maxPrice],
    squareMetersRange: [0, maxSquareMeters],
    furnished: 'Tümü',
    heatingType: 'Tümü',
    deedStatus: 'Tümü',
    tradeable: 'Tümü',
    parking: 'Tümü',
  }), [currentUser?.city, maxPrice, maxSquareMeters]);

  const [filters, setFilters] = useState(initialFilters);

  // max değerler değişirse aralıkları clamp et
  useEffect(() => {
    setFilters(prev => {
      const pr0 = Math.max(0, Math.min(prev.priceRange?.[0] ?? 0, maxPrice));
      const pr1 = Math.max(pr0, Math.min(prev.priceRange?.[1] ?? maxPrice, maxPrice));
      const sr0 = Math.max(0, Math.min(prev.squareMetersRange?.[0] ?? 0, maxSquareMeters));
      const sr1 = Math.max(sr0, Math.min(prev.squareMetersRange?.[1] ?? maxSquareMeters, maxSquareMeters));
      return { ...prev, priceRange: [pr0, pr1], squareMetersRange: [sr0, sr1] };
    });
  }, [maxPrice, maxSquareMeters]);

  // 🔹 kullanıcı geç yüklense bile bir kere varsayılan şehri uygula
  useEffect(() => {
    if (!hasFiltered && currentUser?.city) {
      setFilters(prev => ({ ...prev, city: currentUser.city }));
    }
  }, [currentUser?.city, hasFiltered]);

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
    setHasFiltered(true);
    setGridKey(k => k + 1);
  };

  const resetFilters = () => {
    setFilters({ ...initialFilters });
    setHasFiltered(false);
    setGridKey(k => k + 1);
  };

  const filteredProperties = normalized
    .filter(p => p.isPublished !== false) // sadece açıkça false olanları gizle
    .filter(p => {
      const cityMatch = filters.city === 'Tümü' || p.city === filters.city;
      const priceOk = p.priceNum >= (filters.priceRange?.[0] ?? 0) && p.priceNum <= (filters.priceRange?.[1] ?? maxPrice);
      const sqmOk = p.sqmNum >= (filters.squareMetersRange?.[0] ?? 0) && p.sqmNum <= (filters.squareMetersRange?.[1] ?? maxSquareMeters);
      const listingOk = filters.listingStatus === 'Tümü' || p.listingStatus === filters.listingStatus;
      const typeOk = filters.propertyType === 'Tümü' || p.propertyType === filters.propertyType;
      const hoodOk = filters.neighborhood ? p.neighborhood === filters.neighborhood : true;
      const roomOk = filters.roomCount ? p.roomCount === filters.roomCount : true;
      const furnOk = filters.furnished === 'Tümü' || String(Boolean(p.furnished)) === filters.furnished;
      const heatOk = filters.heatingType === 'Tümü' || p.heatingType === filters.heatingType;
      const deedOk = filters.deedStatus === 'Tümü' || p.deedStatus === filters.deedStatus;
      const tradeOk = filters.tradeable === 'Tümü' || String(Boolean(p.tradeable)) === filters.tradeable;
      const parkOk = filters.parking === 'Tümü' || String(Boolean(p.parking)) === filters.parking;

      return cityMatch && listingOk && typeOk && priceOk && sqmOk && hoodOk && roomOk && furnOk && heatOk && deedOk && tradeOk && parkOk;
    });

  const formatPrice = (price) => new Intl.NumberFormat('tr-TR').format(price);
  const isDaireOrVilla = filters.propertyType === 'Daire' || filters.propertyType === 'Villa';
  const isArsa = filters.propertyType === 'Arsa';
  const titleText = "Talepify!";

  return (
    <>
      <div className="main-title-container">
        <h1 className="main-title">
          {titleText.split("").map((char, index) => (
            <span key={index} style={{ animationDelay: `${index * 50}ms` }}>{char}</span>
          ))}
        </h1>
        <p className="main-subtitle">Emlakçıların İsveç Çakısı!</p>
      </div>

      <div className="portfolio-list-page">
        <div className={isFiltersOpen ? 'filters-wrapper' : 'filters-wrapper filters-wrapper--closed'}>
          <div className="filters">
            <div className="filter-header">
              <h2><FaSearch /> Detaylı Arama</h2>
              <button onClick={() => setIsFiltersOpen(false)} className="filter-collapse-button" title="Filtreleri Gizle"><ChevronLeftIcon /></button>
            </div>

            <div className="filter-group">
              <label><FaCity /> Şehir</label>
              <select value={filters.city} onChange={e => handleFilterChange('city', e.target.value)}>
                <option value="Tümü">Tüm Şehirler</option>
                {turkishCities.map(city => <option key={city} value={city}>{city}</option>)}
              </select>
            </div>

            <div className="filter-buttons">
              <button className={filters.listingStatus === 'Satılık' ? 'active' : ''} onClick={() => handleFilterChange('listingStatus', 'Satılık')}>Satılık</button>
              <button className={filters.listingStatus === 'Kiralık' ? 'active' : ''} onClick={() => handleFilterChange('listingStatus', 'Kiralık')}>Kiralık</button>
            </div>

            <div className="filter-group">
              <label><FaHome /> Portföy Tipi</label>
              <select name="propertyType" value={filters.propertyType} onChange={e => handleFilterChange('propertyType', e.target.value)}>
                <option value="Tümü">Tümü</option>
                <option value="Daire">Daire</option>
                <option value="Villa">Villa</option>
                <option value="Arsa">Arsa</option>
              </select>
            </div>

            <div className="filter-group">
              <label><FaTag /> Fiyat Aralığı (₺)</label>
              <div className="range-labels">
                <span>{formatPrice(filters.priceRange[0])}</span>
                <span>{formatPrice(filters.priceRange[1])}</span>
              </div>
              <Slider range min={0} max={maxPrice} step={50000} value={filters.priceRange} onChange={value => handleFilterChange('priceRange', value)} />
            </div>

            <div className="filter-group">
              <label htmlFor="neighborhood-filter">
                <FaMapMarkedAlt /> Mahalle {currentUser?.city && `(${currentUser.city})`}
              </label>
              <select id="neighborhood-filter" value={filters.neighborhood} onChange={e => handleFilterChange('neighborhood', e.target.value)}>
                <option value="">Tüm Mahalleler</option>
                {atakumNeighborhoods.map(hood => <option key={hood} value={hood}>{hood}</option>)}
              </select>
            </div>

            <div className={`filter-group-wrapper ${!isDaireOrVilla ? 'hidden' : ''}`}>
              <div className="filter-group">
                <label><FaRulerCombined /> Metrekare Aralığı (m²)</label>
                <div className="range-labels"><span>{filters.squareMetersRange[0]} m²</span><span>{filters.squareMetersRange[1]} m²</span></div>
                <Slider range min={0} max={maxSquareMeters} step={5} value={filters.squareMetersRange} onChange={value => handleFilterChange('squareMetersRange', value)} />
              </div>
              <div className="filter-group">
                <label><FaBed /> Oda Sayısı</label>
                <select value={filters.roomCount} onChange={e => handleFilterChange('roomCount', e.target.value)}>
                  <option value="">Tümü</option><option value="1+1">1+1</option><option value="2+1">2+1</option><option value="3+1">3+1</option><option value="4+1">4+1</option><option value="Diğer">Diğer</option>
                </select>
              </div>
              <div className="filter-group">
                <label><FaFire /> Isıtma Tipi</label>
                <select value={filters.heatingType} onChange={e => handleFilterChange('heatingType', e.target.value)}>
                  <option value="Tümü">Tümü</option><option>Doğalgaz</option><option>Yerden Isıtma</option><option>Merkezi Sistem</option>
                </select>
              </div>
              <div className="filter-group">
                <label><FaChair /> Eşya Durumu</label>
                <select value={filters.furnished} onChange={e => handleFilterChange('furnished', e.target.value)}>
                  <option value="Tümü">Farketmez</option><option value="true">Eşyalı</option><option value="false">Eşyasız</option>
                </select>
              </div>
              <div className="filter-group">
                <label><FaCar /> Otopark</label>
                <select value={filters.parking} onChange={e => handleFilterChange('parking', e.target.value)}>
                  <option value="Tümü">Farketmez</option><option value="true">Var</option><option value="false">Yok</option>
                </select>
              </div>
            </div>

            <div className={`filter-group-wrapper ${filters.propertyType !== 'Arsa' ? 'hidden' : ''}`}>
              <div className="filter-group">
                <label><FaRulerCombined /> Metrekare Aralığı (m²)</label>
                <div className="range-labels"><span>{filters.squareMetersRange[0]} m²</span><span>{filters.squareMetersRange[1]} m²</span></div>
                <Slider range min={0} max={maxSquareMeters} step={5} value={filters.squareMetersRange} onChange={value => handleFilterChange('squareMetersRange', value)} />
              </div>
              <div className="filter-group">
                <label><FaExchangeAlt /> Takas</label>
                <select value={filters.tradeable} onChange={e => handleFilterChange('tradeable', e.target.value)}>
                  <option value="Tümü">Farketmez</option><option value="true">Evet</option><option value="false">Hayır</option>
                </select>
              </div>
              <div className="filter-group">
                <label><FaFileContract /> Tapu Durumu (İmar)</label>
                <select value={filters.deedStatus} onChange={e => handleFilterChange('deedStatus', e.target.value)}>
                  <option value="Tümü">Tümü</option>
                  <option value="Arsa Payı">Arsa</option>
                  <option value="Tarla">Tarla</option>
                </select>
              </div>
            </div>

            <button onClick={resetFilters} className="reset-button-inside">Filtreleri Temizle</button>
          </div>
        </div>

        <button onClick={() => setIsFiltersOpen(true)} className={isFiltersOpen ? 'filter-expand-button is-hidden' : 'filter-expand-button'} title="Filtreleri Göster"><ChevronRightIcon /></button>

        <div className="property-list-container">
          <button onClick={() => setIsFiltersOpen(!isFiltersOpen)} className="mobile-filter-toggle-button">
            {isFiltersOpen ? 'Filtreleri Gizle' : 'Filtreleri Göster'}
          </button>

          {hasFiltered && (<div className="list-summary"><strong>{filteredProperties.length}</strong> adet portföy bulundu.</div>)}

          <div className="property-grid" key={gridKey}>
            {filteredProperties.length > 0 ? (
              filteredProperties.map((property, index) => (
                <PortfolioCard
                  key={property.id}
                  property={property}
                  onDeletePortfolio={onDeletePortfolio}
                  style={{ animationDelay: `${index * 50}ms` }}
                />
              ))
            ) : (
              <p className="no-results">Bu kriterlere uygun portföy bulunamadı.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default PortfolioList;
