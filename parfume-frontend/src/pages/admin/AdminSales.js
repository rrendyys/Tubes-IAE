import React, { useState, useEffect, useCallback } from 'react';
import { getRevenueAnalytics, getSalesLogs, getBestSellers } from '../../api/adminService';
import { useAdminSocket, useSocket } from '../../hooks/useSocket';
import ToastNotification, { useToast } from '../../components/ToastNotification';

const AdminSales = () => {
  const [revenue, setRevenue] = useState(null);
  const [salesLogs, setSalesLogs] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Toast notification state
  const { toasts, addToast, removeToast } = useToast();

  // === SOCKET.IO: Join admin room ===
  useAdminSocket();

  // === SOCKET.IO: Listen event pesanan baru ===
  useSocket('new_order', useCallback((data) => {
    console.log('[AdminSales] Received new_order:', data);

    // Tambahkan ke daftar sales logs (di atas)
    setSalesLogs(prev => [data, ...prev]);

    // Update revenue counter
    setRevenue(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        total_pendapatan: (Number(prev.total_pendapatan) || 0) + Number(data.total_harga),
        total_transaksi: (Number(prev.total_transaksi) || 0) + 1
      };
    });

    // Tampilkan toast notifikasi
    addToast({
      type: 'order',
      title: 'Pesanan Baru! 🎉',
      message: `Order #${data.order_id} dari ${data.customer_name || 'Customer'} — Rp ${Number(data.total_harga).toLocaleString('id-ID')}`
    });
  }, [addToast]));

  // === SOCKET.IO: Listen perubahan status order ===
  useSocket('order_status_changed', useCallback((data) => {
    console.log('[AdminSales] Received order_status_changed:', data);

    // Update status di daftar sales logs
    setSalesLogs(prev => prev.map(log => {
      if (log.id === data.order_id || log.order_id === data.order_id) {
        return { ...log, status: data.status };
      }
      return log;
    }));

    // Toast notifikasi perubahan status
    const statusLabel = data.status === 'success' ? 'Berhasil' : 
                        data.status === 'failed' ? 'Gagal' : data.status;
    addToast({
      type: data.status === 'success' ? 'success' : data.status === 'failed' ? 'error' : 'info',
      title: 'Status Pembayaran Update',
      message: `Order #${data.order_id} — ${statusLabel}`
    });
  }, [addToast]));

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    getRevenueAnalytics()
      .then(revData => setRevenue(revData))
      .catch(err => console.error("Error fetching revenue:", err));
      
    getSalesLogs()
      .then(logsData => setSalesLogs(logsData || []))
      .catch(err => console.error("Error fetching sales logs:", err));
      
    getBestSellers()
      .then(bestData => setBestSellers(bestData || []))
      .catch(err => console.error("Error fetching best sellers:", err))
      .finally(() => setLoading(false));
  };

  return (
    <div className="admin-module">
      {/* Toast Notifications */}
      <ToastNotification toasts={toasts} onRemove={removeToast} duration={6000} />

      <div className="admin-module-header">
        <h2>Sales Report</h2>
      </div>

      {revenue && (
        <div className="dashboard-stats" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <div className="stat-card">
            <div className="stat-icon icon-revenue">💰</div>
            <h4>Total Revenue</h4>
            <h2 style={{ color: '#C25B36' }}>Rp {revenue.total_pendapatan?.toLocaleString('id-ID') || 0}</h2>
          </div>
          <div className="stat-card">
            <div className="stat-icon icon-orders">🧾</div>
            <h4>Total Transactions</h4>
            <h2>{revenue.total_transaksi || 0}</h2>
          </div>
        </div>
      )}

      <div className="admin-grid-2col">
        {/* Sales Logs */}
        <div className="admin-card">
          <h3 className="card-title">Recent Sales Logs</h3>
          {loading ? (
            <div className="admin-loading">Loading sales data...</div>
          ) : salesLogs.length === 0 ? (
            <div className="admin-empty">
              <div className="admin-empty-icon">📋</div>
              <p>No sales data available yet.</p>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {salesLogs.map(log => (
                  <tr key={log.id || log.order_id} className={log._isNew ? 'new-order-row' : ''}>
                    <td style={{ fontWeight: 600, fontSize: '0.85rem' }}>#{log.id || log.order_id}</td>
                    <td>{log.customer_name || '-'}</td>
                    <td style={{ color: '#6B7280', fontSize: '0.85rem' }}>
                      {log.created_at 
                        ? new Date(log.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          }) 
                        : '-'
                      }
                    </td>
                    <td style={{ fontWeight: 600, color: '#C25B36' }}>
                      Rp {Number(log.total_harga || 0).toLocaleString('id-ID')}
                    </td>
                    <td>
                      <span className={`status-badge ${(log.status || '').toLowerCase()}`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Best Sellers */}
        <div className="admin-card">
          <h3 className="card-title">Best Sellers</h3>
          {loading ? (
            <div className="admin-loading">Loading best sellers...</div>
          ) : bestSellers.length === 0 ? (
            <div className="admin-empty">
              <div className="admin-empty-icon">🏆</div>
              <p>No best seller data available yet.</p>
            </div>
          ) : (
            <ul className="best-seller-list">
              {bestSellers.map((item, index) => (
                <li key={index} className="best-seller-item">
                  <div className="bs-info">
                    <strong>{item.nama_parfum}</strong>
                    <span className="bs-brand">{item.brand}</span>
                  </div>
                  <div className="bs-stats">
                    <span className="bs-sold">{item.total_sold} sold</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSales;
