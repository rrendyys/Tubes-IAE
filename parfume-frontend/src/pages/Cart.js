import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartAPI } from '../api/axiosConfig';
import '../styles/Cart.css';

const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    fetchCart();
  }, [isLoggedIn, navigate]);

  const fetchCart = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await cartAPI.get('/cart');
      setCartItems(response.data.keranjang || []);
    } catch (err) {
      console.error('Error fetching cart:', err);
      setError(err.response?.data?.message || 'Gagal memuat keranjang');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      await cartAPI.put(`/cart/${itemId}`, {
        jumlah: newQuantity
      });
      fetchCart();
    } catch (err) {
      console.error('Error updating quantity:', err);
      setError(err.response?.data?.message || 'Gagal mengubah jumlah');
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!window.confirm('Hapus item ini dari keranjang?')) return;

    try {
      await cartAPI.delete(`/cart/${itemId}`);
      fetchCart();
    } catch (err) {
      console.error('Error removing item:', err);
      setError(err.response?.data?.message || 'Gagal menghapus item');
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.harga * item.jumlah);
    }, 0);
  };

  if (loading) return <div className="loading">Memuat keranjang...</div>;

  return (
    <div className="cart-container">
      <Link to="/" className="back-link">← Kembali ke Beranda</Link>

      <h1>🛒 Keranjang Belanja</h1>

      {error && <div className="error-message">{error}</div>}

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <p>Keranjang Anda kosong</p>
          <Link to="/" className="continue-shopping-btn">
            Lanjutkan Belanja
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cartItems.map(item => (
              <div key={item.id} className="cart-item">
                <div className="item-image">
                  {item.gambar && (
                    <img
                      src={`http://localhost:5002${item.gambar}`}
                      alt={item.nama}
                    />
                  )}
                </div>

                <div className="item-details">
                  <h3>{item.nama}</h3>
                  <p className="brand">{item.brand}</p>
                  <p className="price">Rp {item.harga?.toLocaleString('id-ID') || 0}</p>
                </div>

                <div className="item-quantity">
                  <button
                    onClick={() => handleUpdateQuantity(item.id, item.jumlah - 1)}
                    className="qty-btn"
                  >
                    −
                  </button>
                  <span>{item.jumlah}</span>
                  <button
                    onClick={() => handleUpdateQuantity(item.id, item.jumlah + 1)}
                    className="qty-btn"
                  >
                    +
                  </button>
                </div>

                <div className="item-subtotal">
                  <p>Rp {(item.harga * item.jumlah)?.toLocaleString('id-ID') || 0}</p>
                </div>

                <button
                  onClick={() => handleRemoveItem(item.id)}
                  className="remove-btn"
                >
                  🗑️ Hapus
                </button>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="summary-row">
              <span>Total:</span>
              <span className="total-amount">
                Rp {calculateTotal()?.toLocaleString('id-ID') || 0}
              </span>
            </div>

            <Link to="/checkout" className="checkout-btn">
              Lanjut ke Pembayaran
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
