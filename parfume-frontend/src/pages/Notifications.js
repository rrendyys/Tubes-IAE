import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationAPI } from '../api/axiosConfig';
import '../styles/Notifications.css';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchNotifications();
  }, [isLoggedIn, navigate]);

  const fetchNotifications = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await notificationAPI.get('/notifications');
      setNotifications(response.data.notifications || []);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.response?.data?.message || 'Gagal memuat notifikasi');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchNotifications();
  };

  if (loading) return <div className="loading">Memuat notifikasi...</div>;

  return (
    <div className="notifications-container">
      <Link to="/" className="back-link">← Kembali ke Beranda</Link>

      <div className="notifications-header">
        <h1>🔔 Notifikasi</h1>
        <button onClick={handleRefresh} className="refresh-btn">
          🔄 Refresh
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {notifications.length === 0 ? (
        <div className="empty-notifications">
          <p>Tidak ada notifikasi</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification, index) => (
            <div key={notification.id || index} className="notification-item">
              <div className="notification-content">
                <p className="notification-message">{notification.pesan}</p>
                {notification.created_at && (
                  <p className="notification-time">
                    {new Date(notification.created_at).toLocaleString('id-ID')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
