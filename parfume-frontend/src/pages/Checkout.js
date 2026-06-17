import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartAPI } from '../api/axiosConfig';
import { useSocket, useOrderRoom } from '../hooks/useSocket';
import '../styles/Checkout.css';

// === MIDTRANS: Load Snap.js dynamically ===
const loadSnapScript = () => {
  return new Promise((resolve, reject) => {
    // Jika sudah ada, langsung resolve
    if (window.snap) {
      resolve(window.snap);
      return;
    }

    // Cek apakah script sudah di-load sebelumnya
    const existingScript = document.querySelector('script[src*="snap.js"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.snap));
      existingScript.addEventListener('error', () => reject(new Error('Failed to load Midtrans Snap.js')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', 'Mid-client-yI0cfmgA7BUCf4Rm');
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Failed to load Midtrans Snap.js'));
    document.head.appendChild(script);
  });
};

const Checkout = () => {
  const [cartItems, setCartItems] = useState([]);
  const [formData, setFormData] = useState({
    nama_penerima: '',
    alamat_pengiriman: '',
    no_hp: ''
  });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // === MIDTRANS + SOCKET.IO STATE ===
  const [orderId, setOrderId] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [snapReady, setSnapReady] = useState(false);
  const totalRef = useRef(0);

  const isLoggedIn = !!localStorage.getItem('token');
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  // === SOCKET.IO: Join order room saat ada orderId ===
  useOrderRoom(orderId);

  // === SOCKET.IO: Listen payment status update ===
  useSocket('payment_status_update', useCallback((data) => {
    console.log('[Checkout] Received payment_status_update via Socket.IO:', data);
    setPaymentStatus(data.status);
  }, []), { enabled: !!orderId });

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchCart();

    // Load Midtrans Snap.js saat mount
    loadSnapScript()
      .then(() => {
        console.log('[Midtrans] Snap.js loaded successfully');
        setSnapReady(true);
      })
      .catch((err) => {
        console.error('[Midtrans] Failed to load Snap.js:', err);
      });
  }, [isLoggedIn, navigate]);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const response = await cartAPI.get('/cart');
      setCartItems(response.data.keranjang || []);
      if (user) {
        setFormData(prev => ({
          ...prev,
          nama_penerima: user.nama || '',
          alamat_pengiriman: user.alamat || '',
          no_hp: user.no_hp || ''
        }));
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
      setError('Gagal memuat keranjang');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.harga * (item.quantity || item.jumlah || 1));
    }, 0);
  };

  // === MAIN CHECKOUT HANDLER ===
  const handleCheckout = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      // 1. Checkout ke backend → dapat order_id + midtrans_token
      const response = await cartAPI.post('/orders/checkout', {
        ...formData,
        total: calculateTotal()
      });

      const { order_id, total_bayar, midtrans_token, midtrans_client_key, midtrans_error } = response.data;

      // Simpan total untuk display di status page
      totalRef.current = total_bayar || calculateTotal();

      // Set orderId untuk Socket.IO order room
      setOrderId(order_id);

      // 2. Jika Midtrans token tersedia, buka Snap popup
      if (midtrans_token && window.snap) {
        // Update client key jika diberikan dari backend
        if (midtrans_client_key) {
          const existingScript = document.querySelector('script[src*="snap.js"]');
          if (existingScript) {
            existingScript.setAttribute('data-client-key', midtrans_client_key);
          }
        }

        window.snap.pay(midtrans_token, {
          onSuccess: (result) => {
            console.log('[Midtrans] Payment success:', result);
            setPaymentStatus('Paid');
            setCheckoutDone(true);
            setProcessing(false);
          },
          onPending: (result) => {
            console.log('[Midtrans] Payment pending:', result);
            setPaymentStatus('Pending');
            setCheckoutDone(true);
            setProcessing(false);
          },
          onError: (result) => {
            console.log('[Midtrans] Payment error:', result);
            setPaymentStatus('Failed');
            setCheckoutDone(true);
            setProcessing(false);
          },
          onClose: () => {
            console.log('[Midtrans] Popup closed by user');
            // User menutup popup tanpa menyelesaikan pembayaran
            setPaymentStatus('Pending');
            setCheckoutDone(true);
            setProcessing(false);
          }
        });
      } else if (midtrans_error) {
        // Midtrans gagal, tetap checkout tapi tampilkan error
        console.error('[Midtrans] Error dari backend:', midtrans_error);
        setPaymentStatus('Pending');
        setCheckoutDone(true);
        setProcessing(false);
        setError('Payment gateway sedang bermasalah. Pesanan Anda sudah tercatat, silakan hubungi admin.');
      } else {
        // Fallback jika snap belum siap
        setPaymentStatus('Pending');
        setCheckoutDone(true);
        setProcessing(false);
      }
    } catch (err) {
      console.error('Error during checkout:', err);
      setError(err.response?.data?.message || 'Checkout gagal. Silakan coba lagi.');
      setProcessing(false);
    }
  };

  // === Helper: Label dan styling status pembayaran ===
  const getPaymentStatusInfo = (status) => {
    switch (status) {
      case 'Paid':
      case 'success':
        return {
          label: 'Pembayaran Berhasil ✅',
          className: 'payment-success',
          description: 'Terima kasih! Pembayaran Anda telah berhasil diproses. Pesanan sedang disiapkan.',
          icon: '🎉'
        };
      case 'Failed':
      case 'failed':
        return {
          label: 'Pembayaran Gagal ❌',
          className: 'payment-failed',
          description: 'Pembayaran gagal atau kadaluarsa. Silakan coba lagi.',
          icon: '😔'
        };
      case 'Pending':
      case 'pending':
      default:
        return {
          label: 'Menunggu Pembayaran ⏳',
          className: 'payment-pending',
          description: 'Silakan selesaikan pembayaran Anda. Status akan diperbarui secara otomatis via real-time.',
          icon: '⏳'
        };
    }
  };

  if (loading) return <div className="loading">Memuat checkout...</div>;

  // === TAMPILAN SETELAH CHECKOUT: Real-time Payment Status ===
  if (checkoutDone && orderId) {
    const statusInfo = getPaymentStatusInfo(paymentStatus);

    return (
      <div className="checkout-container">
        <div className="payment-status-container" id="payment-status-page">
          <div className={`payment-status-card ${statusInfo.className}`}>
            <div className="payment-status-icon">{statusInfo.icon}</div>
            <h2 className="payment-status-title">{statusInfo.label}</h2>
            <p className="payment-status-description">{statusInfo.description}</p>

            <div className="payment-order-info">
              <div className="info-row">
                <span className="info-label">Nomor Pesanan:</span>
                <span className="info-value">#{orderId}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Total Bayar:</span>
                <span className="info-value">Rp {(totalRef.current || 0).toLocaleString('id-ID')}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Status:</span>
                <span className={`info-value status-text ${statusInfo.className}`}>
                  {statusInfo.label}
                </span>
              </div>
            </div>

            {(paymentStatus === 'Pending' || paymentStatus === 'pending') && (
              <div className="payment-waiting-indicator">
                <div className="pulse-dot"></div>
                <span>Menunggu konfirmasi pembayaran secara real-time via WebSocket...</span>
              </div>
            )}

            {error && (
              <div className="midtrans-error-notice">
                <p>⚠️ {error}</p>
              </div>
            )}

            <div className="payment-status-actions">
              {(paymentStatus === 'Paid' || paymentStatus === 'success') && (
                <Link to="/" className="continue-shopping-btn">
                  🛍️ Lanjutkan Belanja
                </Link>
              )}
              {(paymentStatus === 'Failed' || paymentStatus === 'failed') && (
                <>
                  <Link to="/cart" className="continue-shopping-btn">
                    🛒 Kembali ke Keranjang
                  </Link>
                  <Link to="/" className="continue-shopping-btn secondary">
                    🏠 Ke Beranda
                  </Link>
                </>
              )}
              {(paymentStatus === 'Pending' || paymentStatus === 'pending') && (
                <Link to="/" className="continue-shopping-btn secondary">
                  🏠 Kembali ke Beranda
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="checkout-container">
        <div className="empty-cart">
          <p>Keranjang Anda kosong</p>
          <Link to="/" className="continue-shopping-btn">
            Kembali Belanja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <Link to="/cart" className="back-link">← Kembali ke Keranjang</Link>

      <h1>Checkout</h1>

      <div className="checkout-content">
        <div className="checkout-form-section">
          <h2>Data Pengiriman</h2>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleCheckout}>
            <div className="form-group">
              <label htmlFor="nama_penerima">Nama Penerima</label>
              <input
                type="text"
                id="nama_penerima"
                name="nama_penerima"
                value={formData.nama_penerima}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="alamat_pengiriman">Alamat Pengiriman</label>
              <textarea
                id="alamat_pengiriman"
                name="alamat_pengiriman"
                value={formData.alamat_pengiriman}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="no_hp">Nomor HP</label>
              <input
                type="tel"
                id="no_hp"
                name="no_hp"
                value={formData.no_hp}
                onChange={handleChange}
                required
              />
            </div>

            {/* Midtrans handles all payment methods via Snap popup */}
            <div className="midtrans-info">
              <div className="midtrans-info-icon">🔒</div>
              <div className="midtrans-info-text">
                <p className="midtrans-info-title">Pembayaran Aman via Midtrans</p>
                <p className="midtrans-info-desc">Transfer Bank, E-Wallet (GoPay, OVO, DANA), Kartu Kredit/Debit, dan metode lainnya tersedia di halaman pembayaran.</p>
              </div>
            </div>

            <button
              type="submit"
              disabled={processing || !snapReady}
              className="checkout-btn"
            >
              {processing ? (
                <span className="btn-loading">
                  <span className="spinner"></span>
                  Memproses Pembayaran...
                </span>
              ) : !snapReady ? (
                'Menyiapkan Payment Gateway...'
              ) : (
                'Bayar Sekarang'
              )}
            </button>
          </form>
        </div>

        <div className="checkout-summary-section">
          <h2>Ringkasan Pesanan</h2>

          <div className="summary-items">
            {cartItems.map(item => (
              <div key={item.id} className="summary-item">
                <div className="item-info">
<<<<<<< Updated upstream
                  <p className="item-name">{item.nama_parfum}</p>
                  <p className="item-qty">x{item.quantity}</p>
                </div>
                <p className="item-price">
                  Rp {(item.harga * item.quantity)?.toLocaleString('id-ID') || 0}
=======
                  <p className="item-name">{item.nama_parfum || item.nama}</p>
                  <p className="item-qty">x{item.quantity || item.jumlah || 1}</p>
                </div>
                <p className="item-price">
                  Rp {(item.harga * (item.quantity || item.jumlah || 1))?.toLocaleString('id-ID') || 0}
>>>>>>> Stashed changes
                </p>
              </div>
            ))}
          </div>

          <div className="summary-total">
            <h3>Total Pembayaran</h3>
            <p className="total-amount">
              Rp {calculateTotal()?.toLocaleString('id-ID') || 0}
            </p>
          </div>

          <div className="powered-by-midtrans">
            <span>Powered by</span>
            <img src="https://midtrans.com/assets/images/logo-midtrans-color.svg" alt="Midtrans" className="midtrans-logo" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
