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
    try {
      const [revData, logsData, bestData] = await Promise.all([
        getRevenueAnalytics(),
        getSalesLogs(),
        getBestSellers()
      ]);
      setRevenue(revData);
      setSalesLogs(logsData || []);
      setBestSellers(bestData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-module">
      {/* Toast Notifications */}
      <ToastNotification toasts={toasts} onRemove={removeToast} duration={6000} />

      <div className="admin-module-header">
        <h2>Sales Report</h2>
      </div>

      {revenue && (
        <div className="admin-stats-grid mb-4">
          <div className="admin-stat-card bg-primary-light">
            <h3>Total Revenue</h3>
            <p className="stat-value">Rp {revenue.total_pendapatan?.toLocaleString() || 0}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Total Transactions</h3>
            <p className="stat-value">{revenue.total_transaksi || 0}</p>
          </div>
        </div>
      )}

      <div className="admin-grid-2col">
        {/* Sales Logs */}
        <div className="admin-card">
          <h3 className="card-title">Recent Sales Logs</h3>
          {loading ? <p>Loading logs...</p> : (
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
                    <td>#{log.id || log.order_id}</td>
                    <td>{log.customer_name || '-'}</td>
                    <td>{log.created_at ? new Date(log.created_at).toLocaleDateString() : '-'}</td>
                    <td>Rp {Number(log.total_harga || 0).toLocaleString()}</td>
                    <td><span className={`status-badge ${(log.status || '').toLowerCase()}`}>{log.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Best Sellers */}
        <div className="admin-card">
          <h3 className="card-title">Best Sellers</h3>
          {loading ? <p>Loading best sellers...</p> : (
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
              {bestSellers.length === 0 && <p>No data available</p>}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSales;
