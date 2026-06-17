import AdminDashboard from "../pages/admin/AdminDashboard";
import React from 'react';
import { Navigate } from 'react-router-dom';
import { Route } from 'react-router-dom';

const AdminRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const rawUser = localStorage.getItem('user');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let user = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch (e) {
    return <Navigate to="/login" replace />;
  }

  if (!user || !user.role || user.role.toLowerCase() !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AdminRoute;
