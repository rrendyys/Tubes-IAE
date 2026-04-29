import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartAPI } from '../api/axiosConfig';
import '../styles/Checkout.css';

const Checkout = () => {
  const [cartItems, setCartItems] = useState([]);
  const [formData, setFormData] = useState({
    nama_penerima: '',
    alamat_pengiriman: '',
    no_hp: '',
    metode_pembayaran: 'bank_transfer'
  });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const isLoggedIn = !!localStorage.getItem('token');
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchCart();
  }, [isLoggedIn, navigate]);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const response = await cartAPI.get('/cart');
      setCartItems(response.data.keranjang || []);
      if (user) {
        setFormData(prev => ({
          ...prev,
          nama_penerima: user.nama,
          alamat_pengiriman: user.alamat,
          no_hp: user.no_hp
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
      return total + (item.harga * item.jumlah);
    }, 0);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');

    try {
      const response = await cartAPI.post('/cart/checkout', {
        ...formData,
        total: calculateTotal()
      });

      alert('Pesanan berhasil dibuat! Nomor pesanan: ' + response.data.nomor_pesanan);
      navigate('/');
    } catch (err) {
      console.error('Error during checkout:', err);
      setError(err.response?.data?.message || 'Checkout gagal');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="loading">Memuat checkout...</div>;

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

            <div className="form-group">
              <label htmlFor="metode_pembayaran">Metode Pembayaran</label>
              <select
                id="metode_pembayaran"
                name="metode_pembayaran"
                value={formData.metode_pembayaran}
                onChange={handleChange}
              >
                <option value="bank_transfer">Transfer Bank</option>
                <option value="kartu_kredit">Kartu Kredit</option>
                <option value="cod">Cash on Delivery</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="checkout-btn"
            >
              {processing ? 'Memproses...' : 'Selesaikan Pemesanan'}
            </button>
          </form>
        </div>

        <div className="checkout-summary-section">
          <h2>Ringkasan Pesanan</h2>

          <div className="summary-items">
            {cartItems.map(item => (
              <div key={item.id} className="summary-item">
                <div className="item-info">
                  <p className="item-name">{item.nama}</p>
                  <p className="item-qty">x{item.jumlah}</p>
                </div>
                <p className="item-price">
                  Rp {(item.harga * item.jumlah)?.toLocaleString('id-ID') || 0}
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
        </div>
      </div>
    </div>
  );
};

export default Checkout;
