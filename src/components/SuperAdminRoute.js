import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function SuperAdminRoute({ children }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // Tasarıma dokunmamak için loader koymuyoruz

  if (!currentUser) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  const role = String(currentUser.role || '').toLowerCase();
  const isAllowed = role === 'superadmin' || role === 'owner'; // owner da izinli olsun istersen

  if (!isAllowed) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return children;
}

export default SuperAdminRoute;
