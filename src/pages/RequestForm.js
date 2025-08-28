import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Slider from 'rc-slider';
import { FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import 'rc-slider/assets/index.css';
import './RequestForm.css';

const atakumNeighborhoods = ["Aksu","Alanlı","Atakent","Balaç","Beypınar","Büyükkolpınar","Cumhuriyet","Çamlıyazı","Çatalçam","Denizevleri","Elmaçukuru","Erikli","Esenevler","Güzelyalı","İncesu","İstiklal","Karakavuk","Kamalı","Kesilli","Körfez","Küçükkolpınar","Mevlana","Mimar Sinan","Taflan","Yeni Mahalle","Yeşiltepe"].sort();

function RequestForm({ onAddRequest }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [showSuccess, setShowSuccess] = useState(false);
  const [visibleNeighborhoods, setVisibleNeighborhoods] = useState(2);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    listingStatus: 'Satılık',
    budget: [500000, 10000000],
    squareMeters: [50, 350],
    roomCount: '',
    neighborhood1: '',
    neighborhood2: '',
    neighborhood3: '',
    neighborhood4: '',
    buildingAge: [0, 40],
    floor: [0, 20],
    publishToPool: true,
  });

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      budget: prev.listingStatus === 'Kiralık' ? [0, 50000] : [500000, 10000000]
    }));
  }, [formData.listingStatus]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSliderChange = (name, value) => setFormData(prev => ({ ...prev, [name]: value }));
  const handleStatusClick = (status) => setFormData(prev => ({ ...prev, listingStatus: status }));

  const handleSubmit = (e) => {
    e.preventDefault();

    // Giriş zorunlu: aksi halde Taleplerim sayfasında görünmez
    const uidOrId = currentUser ? (currentUser.uid || currentUser.id) : null;
    if (!uidOrId) {
      alert("Talep oluşturmak için lütfen giriş yapın.");
      navigate("/admin/login");
      return;
    }

    const submissionData = {
      clientName: formData.name,
      clientPhone: formData.phone,
      propertyType: formData.listingStatus,
      roomCount: formData.roomCount,
      maxBudget: formData.budget[1],
      minSqMeters: formData.squareMeters[0],
      maxSqMeters: formData.squareMeters[1],
      locations: [formData.neighborhood1, formData.neighborhood2, formData.neighborhood3, formData.neighborhood4].filter(Boolean),
      notes: '',
      publishToPool: formData.publishToPool,

      // Taleplerim ve Havuz için şart alanlar:
      createdAt: Date.now(),
      status: 'Yeni',
      agentId: uidOrId,
      agentName: currentUser?.name || 'Danışman',
      agentPicture: currentUser?.profilePicture || null,
      agentPhone: currentUser?.phone || null,
      agentOfficeName: currentUser?.officeName || null,
    };

    if (typeof onAddRequest === 'function') onAddRequest(submissionData);

    setShowSuccess(true);
    setTimeout(() => navigate('/talepler'), 2500);
  };

  const formatPrice = (price) => new Intl.NumberFormat('tr-TR').format(price);
  const maxBudget = formData.listingStatus === 'Kiralık' ? 200000 : 20000000;
  const budgetStep = formData.listingStatus === 'Kiralık' ? 1000 : 100000;

  return (
    <>
      {showSuccess && (
        <div className="success-overlay">
          <div className="success-box">
            <div className="success-checkmark"><FaCheckCircle /></div>
            <h2>Talebiniz Alınmıştır!</h2>
            <p>Sayfaya yönlendiriliyorsunuz...</p>
          </div>
        </div>
      )}

      <div className="request-form-container">
        <h2>Müşteri Talep Formu</h2>
        <p className="form-subtitle">Ekibimiz, kriterlerinize en uygun portföyleri sizin için bulup en kısa sürede iletişime geçsin.</p>

        <form onSubmit={handleSubmit} className="portfolio-form">
          <div className="form-section">
            <h3>İletişim Bilgileriniz</h3>
            <div className="form-grid">
              <div className="form-group"><label>Adınız Soyadınız</label><input type="text" name="name" value={formData.name} onChange={handleChange} required /></div>
              <div className="form-group"><label>Telefon Numaranız</label><input type="tel" name="phone" value={formData.phone} onChange={handleChange} required /></div>
            </div>
          </div>

          <div className="form-section">
            <h3>Mülk Kriterleriniz</h3>
            <div className="form-grid">
              <div className="form-group">
                <label>İşlem Türü</label>
                <div className="status-toggle-buttons">
                  <button type="button" className={formData.listingStatus === 'Satılık' ? 'active' : ''} onClick={() => handleStatusClick('Satılık')}>Satılık</button>
                  <button type="button" className={formData.listingStatus === 'Kiralık' ? 'active' : ''} onClick={() => handleStatusClick('Kiralık')}>Kiralık</button>
                </div>
              </div>
              <div className="form-group">
                <label>Oda Sayısı</label>
                <select name="roomCount" value={formData.roomCount} onChange={handleChange}>
                  <option value="">Farketmez</option>
                  <option>1+1</option>
                  <option>2+1</option>
                  <option>3+1</option>
                  <option>4+1 ve üzeri</option>
                </select>
              </div>
            </div>

            <div className="form-group slider-group">
              <label>Bütçe Aralığınız (₺)</label>
              <div className="range-labels"><span>{formatPrice(formData.budget[0])} ₺</span><span>{formatPrice(formData.budget[1])} ₺</span></div>
              <Slider range min={0} max={maxBudget} step={budgetStep} value={formData.budget} onChange={value => handleSliderChange('budget', value)} />
            </div>

            <div className="form-group slider-group">
              <label>Metrekare Aralığı</label>
              <div className="range-labels"><span>{formData.squareMeters[0]} m²</span><span>{formData.squareMeters[1] === 350 ? '350+' : `${formData.squareMeters[1]} m²`}</span></div>
              <Slider range min={0} max={350} step={10} value={formData.squareMeters} onChange={value => handleSliderChange('squareMeters', value)} />
            </div>

            <div className="form-group slider-group">
              <label>Bina Yaşı Aralığı</label>
              <div className="range-labels"><span>Sıfır</span><span>{formData.buildingAge[1] === 40 ? '40+' : `${formData.buildingAge[1]} Yaş`}</span></div>
              <Slider range min={0} max={40} value={formData.buildingAge} onChange={value => handleSliderChange('buildingAge', value)} />
            </div>

            <div className="form-group slider-group">
              <label>Tercih Edilen Kat Aralığı</label>
              <div className="range-labels"><span>{formData.floor[0] === 0 ? 'Zemin' : `${formData.floor[0]}. Kat`}</span><span>{formData.floor[1] === 20 ? '20+' : `${formData.floor[1]}. Kat`}</span></div>
              <Slider range min={0} max={20} value={formData.floor} onChange={value => handleSliderChange('floor', value)} />
            </div>
          </div>

          <div className="form-section">
            <h3>Konum Tercihleriniz</h3>
            <div className="form-grid">
              <div className="form-group"><label>1. Tercih Mahalle</label><select name="neighborhood1" value={formData.neighborhood1} onChange={handleChange}><option value="">Seçiniz...</option>{atakumNeighborhoods.map(hood => <option key={`n1-${hood}`} value={hood}>{hood}</option>)}</select></div>
              <div className="form-group"><label>2. Tercih Mahalle</label><select name="neighborhood2" value={formData.neighborhood2} onChange={handleChange}><option value="">Seçiniz...</option>{atakumNeighborhoods.map(hood => <option key={`n2-${hood}`} value={hood}>{hood}</option>)}</select></div>
              {visibleNeighborhoods > 2 && (
                <>
                  <div className="form-group"><label>3. Tercih Mahalle</label><select name="neighborhood3" value={formData.neighborhood3} onChange={handleChange}><option value="">Seçiniz...</option>{atakumNeighborhoods.map(hood => <option key={`n3-${hood}`} value={hood}>{hood}</option>)}</select></div>
                  <div className="form-group"><label>4. Tercih Mahalle</label><select name="neighborhood4" value={formData.neighborhood4} onChange={handleChange}><option value="">Seçiniz...</option>{atakumNeighborhoods.map(hood => <option key={`n4-${hood}`} value={hood}>{hood}</option>)}</select></div>
                </>
              )}
            </div>
            {visibleNeighborhoods < 4 && (
              <button type="button" onClick={() => setVisibleNeighborhoods(4)} className="add-more-btn">
                Daha Fazla Konum Ekle
              </button>
            )}
          </div>
          
          <div className="form-section">
            <h3>Yayın Ayarları</h3>
            <div className="form-group-checkbox">
              <input type="checkbox" id="publishToPool" name="publishToPool" checked={formData.publishToPool} onChange={handleChange} />
              <label htmlFor="publishToPool">
                Talep havuzunda yayınlansın
                <span className="checkbox-help-text">(Bu ayar açıkken tüm şehir bu talebi görüntüleyebilir)</span>
              </label>
            </div>
          </div>

          <button type="submit" className="submit-btn">Talebi Ekle</button>
        </form>
      </div>
    </>
  );
}

export default RequestForm;
