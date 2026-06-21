import React, { useState, useEffect } from 'react';
import { getAllUsers, updateUserStatus, getUserStats } from '../../api/adminService';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const usersData = await getAllUsers();
      setUsers(usersData || []);
      const statsData = await getUserStats();
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active';
    if (window.confirm(`Are you sure you want to change status to ${newStatus}?`)) {
      try {
        await updateUserStatus(id, newStatus);
        fetchData();
      } catch (err) {
        alert("Failed to update status");
      }
    }
  };

  return (
    <div className="eduka-dashboard">
      <div className="admin-welcome">
        <h1>User Management 👥</h1>
        <p>Kelola data pelanggan dan admin yang terdaftar di sistem.</p>
      </div>
      {stats && (
        <div className="dashboard-stats-gradient" style={{ marginBottom: '2rem' }}>
          <div className="stat-card-gradient card-products">
            <div className="card-gradient-content">
              <h4>Total Users</h4>
              <h2>{stats.total_users}</h2>
              <p className="card-gradient-sub">Semua pengguna terdaftar</p>
            </div>
            <div className="card-gradient-icon">👥</div>
          </div>
          <div className="stat-card-gradient card-users">
            <div className="card-gradient-content">
              <h4>Active Users</h4>
              <h2>{stats.active_users}</h2>
              <p className="card-gradient-sub">Pengguna status aktif</p>
            </div>
            <div className="card-gradient-icon">✅</div>
          </div>
          <div className="stat-card-gradient card-orders">
            <div className="card-gradient-content">
              <h4>Suspended Users</h4>
              <h2>{stats.suspended_users}</h2>
              <p className="card-gradient-sub">Pengguna diblokir</p>
            </div>
            <div className="card-gradient-icon">⚠️</div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="admin-loading">Loading users...</div>
      ) : (
        <div className="eduka-chart-card-light mt-4" style={{ padding: '1.5rem 2rem' }}>
          <div className="eduka-card-header" style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(22, 36, 37, 0.05)' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '1.25rem', color: 'var(--admin-deep-black)' }}>Daftar Pengguna</h3>
          </div>
          <div>
            {users.length === 0 ? (
              <div className="no-data-msg">Belum ada pengguna terdaftar.</div>
            ) : (
              <table className="admin-table" style={{ boxShadow: 'none', border: 'none', background: 'transparent' }}>
                <thead>
                  <tr>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>User</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Email</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Role</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Joined Date</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Status</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, index) => {
                    const isBlocked = u.status === 'blocked' || u.status === 'suspended';
                    const PASTEL_BGS = ["rgba(194, 91, 54, 0.1)", "rgba(49, 77, 79, 0.1)", "rgba(34, 197, 94, 0.1)", "rgba(59, 130, 246, 0.1)", "rgba(168, 85, 247, 0.1)"];
                    const COLORS = ["#C25B36", "#314D4F", "#22C55E", "#3B82F6", "#A855F7"];
                    
                    return (
                      <tr key={u.id}>
                        <td style={{ background: 'transparent' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div 
                              className="profile-avatar" 
                              style={{ 
                                width: '36px', height: '36px', borderRadius: '50%',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold',
                                backgroundColor: PASTEL_BGS[index % PASTEL_BGS.length],
                                color: COLORS[index % COLORS.length]
                              }}
                            >
                              {u.nama ? u.nama.charAt(0).toUpperCase() : '?'}
                            </div>
                            <strong style={{ fontSize: '0.95rem', color: '#162425' }}>{u.nama}</strong>
                          </div>
                        </td>
                        <td style={{ color: '#6B7280', background: 'transparent' }}>{u.email}</td>
                        <td style={{ background: 'transparent' }}>
                          <span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td style={{ color: '#6B7280', fontSize: '0.85rem', background: 'transparent' }}>
                          {new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ background: 'transparent' }}>
                          <strong style={{ color: isBlocked ? '#DC2626' : '#22C55E', fontSize: '0.85rem' }}>
                            {isBlocked ? 'Blocked' : 'Active'}
                          </strong>
                        </td>
                        <td style={{ textAlign: 'right', background: 'transparent' }}>
                          {u.role !== 'admin' && (
                            <button 
                              className="admin-btn-outline" 
                              onClick={() => handleStatusChange(u.id, u.status || 'active')}
                              style={{ 
                                borderColor: isBlocked ? '#22C55E' : '#DC2626', 
                                color: isBlocked ? '#16a34a' : '#DC2626',
                                fontSize: '0.75rem',
                                padding: '0.4rem 0.8rem',
                                marginRight: 0
                              }}
                            >
                              {isBlocked ? 'Unblock' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
