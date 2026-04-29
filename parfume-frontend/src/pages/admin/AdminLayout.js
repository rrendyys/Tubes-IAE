import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import '../../styles/Admin.css';

const AdminLayout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-logo">
          <h2>Admin Panel</h2>
        </div>
        <nav className="admin-nav">
          <NavLink to="/admin/products" className={({isActive}) => isActive ? "admin-link active" : "admin-link"}>
            📦 Products
          </NavLink>
          <NavLink to="/admin/users" className={({isActive}) => isActive ? "admin-link active" : "admin-link"}>
            👥 Users
          </NavLink>
          <NavLink to="/admin/sales" className={({isActive}) => isActive ? "admin-link active" : "admin-link"}>
            📊 Sales Report
          </NavLink>
        </nav>
        <button className="admin-logout-btn" onClick={handleLogout}>
          🚪 Logout
        </button>
      </aside>

      <main className="admin-main-content">
        <header className="admin-header">
          <div className="admin-header-title">Dashboard</div>
          <div className="admin-header-actions">
            <button className="back-home-btn" onClick={() => navigate('/')}>
              🌐 Back to Site
            </button>
          </div>
        </header>
        <div className="admin-content-wrapper">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
