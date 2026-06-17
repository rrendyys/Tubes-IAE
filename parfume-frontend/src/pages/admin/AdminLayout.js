import React, { useState, useCallback } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSocketStatus, useAdminSocket, useSocket } from '../../hooks/useSocket';
import '../../styles/Admin.css';


const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isConnected } = useSocketStatus();
  const [newOrderCount, setNewOrderCount] = useState(0);

  // === SOCKET.IO: Join admin room dari layout ===
  useAdminSocket();

  // === SOCKET.IO: Count pesanan baru untuk badge ===
  useSocket('new_order', useCallback(() => {
    setNewOrderCount(prev => prev + 1);
  }, []));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Dynamic header title based on current route
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/admin/products')) return 'Products';
    if (path.includes('/admin/users')) return 'Users';
    return 'Dashboard';
  };

  return (
    <div className="admin-layout">

      <aside className="admin-sidebar">

        <div className="admin-logo">
          <h2>HMNS</h2>
          <div className="admin-logo-subtitle">Admin Panel</div>
        </div>

        <nav className="admin-nav">

          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) =>
              isActive ? "admin-link active" : "admin-link"
            }
            onClick={() => setNewOrderCount(0)}
          >
            <svg className="link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
            Dashboard

            {newOrderCount > 0 && (
              <span className="nav-badge">
                {newOrderCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/admin/products"
            className={({ isActive }) =>
              isActive ? "admin-link active" : "admin-link"
            }
          >
            <svg className="link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
            Products
          </NavLink>

          <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              isActive ? "admin-link active" : "admin-link"
            }
          >
            <svg className="link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            Users
          </NavLink>

        </nav>

        <button
          className="admin-logout-btn"
          onClick={handleLogout}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign Out
        </button>

      </aside>

      <main className="admin-main-content">

        <header className="admin-header">

          <div className="admin-header-title">
            {getPageTitle()}
          </div>

          <div className="admin-header-actions">
            {/* Action buttons removed per user request */}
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
