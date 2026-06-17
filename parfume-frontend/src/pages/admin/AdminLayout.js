import React, { useState, useCallback } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSocketStatus, useAdminSocket, useSocket } from '../../hooks/useSocket';
import '../../styles/Admin.css';


const AdminLayout = () => {
  const navigate = useNavigate();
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

  const handleSalesClick = () => {
    // Reset badge saat klik Sales Report
    setNewOrderCount(0);
  };

return (
  <div className="admin-layout">

    <aside className="admin-sidebar">

      <div className="admin-logo">
        <h2>Admin Panel</h2>
      </div>

      <nav className="admin-nav">

        <NavLink
          to="/admin/dashboard"
          className={({ isActive }) =>
            isActive ? "admin-link active" : "admin-link"
          }
        >
          📊 Dashboard
        </NavLink>

        <NavLink
          to="/admin/products"
          className={({ isActive }) =>
            isActive ? "admin-link active" : "admin-link"
          }
        >
          📦 Products
        </NavLink>

        <NavLink
          to="/admin/users"
          className={({ isActive }) =>
            isActive ? "admin-link active" : "admin-link"
          }
        >
          👥 Users
        </NavLink>

        <NavLink
          to="/admin/sales"
          className={({ isActive }) =>
            isActive ? "admin-link active" : "admin-link"
          }
          onClick={handleSalesClick}
        >
          📈 Sales Report

          {newOrderCount > 0 && (
            <span className="nav-badge">
              {newOrderCount}
            </span>
          )}
        </NavLink>

      </nav>

      <button
        className="admin-logout-btn"
        onClick={handleLogout}
      >
        🚪 Logout
      </button>

    </aside>

    <main className="admin-main-content">

      <header className="admin-header">

        <div className="admin-header-title">
          Dashboard
        </div>

        <div className="admin-header-actions">

          <div
            className={`socket-status ${
              isConnected ? "connected" : "disconnected"
            }`}
          >
            <span className="socket-status-dot"></span>

            <span className="socket-status-text">
              {isConnected
                ? "Real-time Active"
                : "Connecting..."}
            </span>
          </div>

          <button
            className="back-home-btn"
            onClick={() => navigate("/")}
          >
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
