import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { cartAPI, API_ENDPOINTS } from '../api/axiosConfig';
import { Package, ChevronDown, ChevronUp, ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle, ShoppingBag } from 'lucide-react';
import '../styles/OrderHistory.css';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState({});
  const [loadingDetails, setLoadingDetails] = useState({});
  const navigate = useNavigate();

  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [isLoggedIn, navigate]);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await cartAPI.get('/orders/my-orders');
      setOrders(response.data || []);
    } catch (err) {
      if (err.response?.status === 404) {
        setOrders([]);
      } else {
        setError(err.response?.data?.message || 'Gagal memuat riwayat pesanan');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderDetails = async (orderId) => {
    if (orderDetails[orderId]) return; // already fetched
    setLoadingDetails(prev => ({ ...prev, [orderId]: true }));
    try {
      const response = await cartAPI.get(`/orders/details/${orderId}`);
      setOrderDetails(prev => ({ ...prev, [orderId]: response.data || [] }));
    } catch (err) {
      console.error('Error fetching order details:', err);
    } finally {
      setLoadingDetails(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const toggleOrder = (orderId) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
    } else {
      setExpandedOrder(orderId);
      fetchOrderDetails(orderId);
    }
  };

  const getStatusInfo = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'success' || s === 'paid') {
      return { label: 'Berhasil', className: 'status-success', icon: <CheckCircle size={14} /> };
    }
    if (s === 'failed' || s === 'cancelled' || s === 'cancel') {
      return { label: 'Gagal', className: 'status-failed', icon: <XCircle size={14} /> };
    }
    if (s === 'pending') {
      return { label: 'Menunggu', className: 'status-pending', icon: <Clock size={14} /> };
    }
    if (s === 'challenge') {
      return { label: 'Verifikasi', className: 'status-challenge', icon: <AlertCircle size={14} /> };
    }
    return { label: status || 'Unknown', className: 'status-default', icon: <Clock size={14} /> };
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const options = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString('id-ID', options);
  };

  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString('id-ID');
  };

  if (loading) {
    return (
      <div className="order-history-page">
        <div className="order-history-loading">
          <div className="loading-spinner"></div>
          <p>Memuat riwayat pesanan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="order-history-page">
      <div className="order-history-overlay">

        {/* NAVBAR */}
        <div className="order-history-navbar">
          <button className="oh-back-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} strokeWidth={1.5} /> Back
          </button>
        </div>

        {/* CONTENT */}
        <div className="order-history-content">
          <div className="order-history-box">
            <div className="oh-header">
              <div className="oh-header-left">
                <Package size={28} strokeWidth={1.5} />
                <div>
                  <h2>Riwayat Pesanan</h2>
                  <p className="oh-subtitle">{orders.length} pesanan ditemukan</p>
                </div>
              </div>
            </div>

            {error && <div className="oh-error">{error}</div>}

            {orders.length === 0 ? (
              <div className="oh-empty">
                <ShoppingBag size={48} strokeWidth={1} className="oh-empty-icon" />
                <h3>Belum Ada Pesanan</h3>
                <p>Anda belum melakukan pemesanan. Temukan parfum favorit Anda!</p>
                <Link to="/catalog" className="oh-shop-btn">Jelajahi Koleksi</Link>
              </div>
            ) : (
              <div className="oh-orders-list">
                {orders.map((order) => {
                  const statusInfo = getStatusInfo(order.status);
                  const isExpanded = expandedOrder === order.id;
                  const details = orderDetails[order.id] || [];
                  const isLoadingDetail = loadingDetails[order.id];

                  return (
                    <div key={order.id} className={`oh-order-card ${isExpanded ? 'expanded' : ''}`}>
                      {/* ORDER HEADER - clickable */}
                      <div className="oh-order-header" onClick={() => toggleOrder(order.id)}>
                        <div className="oh-order-main">
                          <div className="oh-order-id">
                            <span className="oh-label">Pesanan</span>
                            <span className="oh-value">#{order.id}</span>
                          </div>
                          <div className="oh-order-date">
                            <Clock size={13} />
                            <span>{formatDate(order.created_at)}</span>
                          </div>
                        </div>
                        <div className="oh-order-right">
                          <div className="oh-order-total">
                            <span className="oh-label">Total</span>
                            <span className="oh-value">Rp {formatCurrency(order.total_harga)}</span>
                          </div>
                          <div className={`oh-status-badge ${statusInfo.className}`}>
                            {statusInfo.icon}
                            <span>{statusInfo.label}</span>
                          </div>
                          <div className="oh-expand-icon">
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </div>
                        </div>
                      </div>

                      {/* ORDER DETAILS - expandable */}
                      {isExpanded && (
                        <div className="oh-order-details">
                          {isLoadingDetail ? (
                            <div className="oh-details-loading">
                              <div className="loading-spinner small"></div>
                              <span>Memuat detail...</span>
                            </div>
                          ) : details.length === 0 ? (
                            <p className="oh-no-details">Detail pesanan tidak tersedia</p>
                          ) : (
                            <div className="oh-items-list">
                              <div className="oh-items-header">
                                <span>Produk</span>
                                <span>Jumlah</span>
                              </div>
                              {details.map((item, idx) => (
                                <div key={idx} className="oh-item-row">
                                  <div className="oh-item-info">
                                    <span className="oh-item-name">{item.nama_parfum || 'Parfum'}</span>
                                    <span className="oh-item-brand">{item.brand || ''}</span>
                                  </div>
                                  <span className="oh-item-qty">×{item.quantity}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderHistory;
