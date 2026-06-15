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
    <div className="admin-module">
      <div className="admin-module-header">
        <h2>User Management</h2>
      </div>

      {stats && (
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <h3>Total Users</h3>
            <p className="stat-value">{stats.total_users}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Active Users</h3>
            <p className="stat-value text-success">{stats.active_users}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Suspended Users</h3>
            <p className="stat-value text-danger">{stats.suspended_users}</p>
          </div>
        </div>
      )}

      {loading ? <p>Loading users...</p> : (
        <table className="admin-table mt-4">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.nama}</td>
                <td>{u.email}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>{u.role}</span></td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td>
                  {u.role !== 'admin' && (
                    <button className="admin-btn-outline" onClick={() => handleStatusChange(u.id, u.status || 'active')}>
                      Toggle Status
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminUsers;
