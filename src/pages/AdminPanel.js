import React from 'react';
import { useAuth } from '../context/AuthContext';
import moment from 'moment';
import 'moment/locale/tr';
import './AdminPanel.css';

moment.locale('tr');

function AdminPanel({ users = [], onExtendSubscription, onDeleteUser }) {
  const { currentUser } = useAuth();

  const regularUsers = users.filter(user => String(user.role || '').toLowerCase() !== 'superadmin');

  return (
    <div className="admin-panel-container">
      <h1>Süper Admin Yönetim Paneli</h1>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Kullanıcı</th>
            <th>İletişim</th>
            <th>Abonelik Durumu</th>
            <th>Bitiş Tarihi</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {regularUsers.map(user => {
            const sub = user.subscription;
            const statusText = sub?.status === 'active' ? 'Aktif' : 'Süresi Dolmuş';
            const endText = sub?.endDate ? moment(sub.endDate).format('LL') : 'Yok';
            return (
              <tr key={user.id}>
                <td>
                  <div className="user-info">
                    <img
                      src={user.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'Kullanıcı')}`}
                      alt={user.name}
                      className="user-avatar"
                    />
                    <div className="user-name-role">
                      <div className="name">{user.name || user.email || user.id}</div>
                      <div className="role">{user.role || '-'}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div>{user.email || '-'}</div>
                  <div>{user.phone || '-'}</div>
                </td>
                <td className="status-cell">
                  {sub ? (
                    <>
                      <span className={`status ${sub.status}`}>{statusText}</span>
                      <div>{sub.plan}</div>
                    </>
                  ) : (
                    <span className="status none">Yok</span>
                  )}
                </td>
                <td>{endText}</td>
                <td className="actions-cell">
                  <button onClick={() => onExtendSubscription(user.id)} className="extend-btn">
                    1 Ay Uzat
                  </button>
                  <button onClick={() => onDeleteUser(user.id)} className="delete-btn">
                    Hesabı Sil
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default AdminPanel;
