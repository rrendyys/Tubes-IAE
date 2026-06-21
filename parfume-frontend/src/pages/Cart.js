import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartAPI, API_ENDPOINTS } from '../api/axiosConfig';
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
      setCartItems(response.data.keranjang || response.data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your luxury collection');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;
    try {
      await cartAPI.patch(`/cart/${itemId}`, { quantity: newQuantity });
      fetchCart();
    } catch (err) {
      setError('Unable to update item quantity');
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!window.confirm('Remove this perfume from your private collection?')) return;
    try {
      await cartAPI.delete(`/cart/${itemId}`);
      fetchCart();
    } catch (err) {
      setError('Unable to remove item');
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      const harga = Number(item.harga) || 0;
      const quantity = Number(item.quantity) || 0;
      return total + (harga * quantity);
    }, 0);
  };

  if (loading) return <div className="loading">Preparing Your Luxury Perfume Experience...</div>;

  return (
    <div className="cart-page">
      <div className="cart-overlay">
        
        {/* NAVBAR - TOMBOL BACK */}
        <div className="cart-navbar">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <span className="back-icon">←</span> Back
          </button>
        </div>

        {/* MAIN SECTION */}
        <div className="cart-content">
          <div className="cart-right">
            <div className="cart-box">
              <h2>Your Private Collection</h2>

              {error && <div className="error-message">{error}</div>}

              {cartItems.length === 0 ? (
                <div className="empty-cart">
                  <p>Your luxury perfume collection is still empty</p>
                  <button onClick={() => navigate('/')} className="shop-btn">Discover Collection</button>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cartItems.map((item) => (
                      <div key={item.id} className="cart-card">
                        <div className="item-image">
                          <img 
                            src={item.gambar ? `${API_ENDPOINTS.PRODUCT}/uploads/${item.gambar}` : "/images/fallback.jpg"} 
                            alt={item.nama_parfum || "Perfume"} 
                            onError={(e) => { e.target.src = "/images/fallback.jpg"; }}
                          />
                        </div>
                        <div className="item-info">
                          <h3>{item.nama_parfum}</h3>
                          <p>{item.brand}</p>
                        </div>
                        <div className="quantity-box">
                          <button onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}>−</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}>+</button>
                        </div>
                        <div className="subtotal">
                          Rp {(item.harga * item.quantity)?.toLocaleString('id-ID') || 0}
                        </div>
                        <button className="delete-btn" onClick={() => handleRemoveItem(item.id)}>✕</button>
                      </div>
                    ))}
                  </div>

                  <div className="summary-box">
                    <div className="total-row">
                      <span>Total Investment</span>
                      <strong>Rp {calculateTotal().toLocaleString('id-ID')}</strong>
                    </div>
                    <button className="checkout-btn" onClick={() => navigate('/checkout')}>
                      Secure Checkout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;