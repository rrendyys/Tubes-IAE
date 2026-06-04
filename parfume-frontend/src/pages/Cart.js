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
      console.error(err);
      setError(
        err.response?.data?.message ||
        'Failed to load your luxury collection'
      );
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
      console.error(err);
      setError(
        err.response?.data?.message ||
        'Unable to update item quantity'
      );
    }
  };

  const handleRemoveItem = async (itemId) => {
    const confirmDelete = window.confirm(
      'Remove this perfume from your private collection?'
    );

    if (!confirmDelete) return;

    try {
      await cartAPI.delete(`/cart/${itemId}`);
      fetchCart();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ||
        'Unable to remove item'
      );
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.harga * item.jumlah);
    }, 0);
  };

  if (loading) {
    return (
      <div className="loading">
        Preparing Your Luxury Perfume Experience...
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-overlay">

        {/* NAVBAR */}
        <div className="cart-navbar">
          <Link to="/" className="logo">
            Luxury Perfume
          </Link>

          <div className="nav-menu">
            <Link to="/">Home</Link>
            <Link to="/products">Collection</Link>
            <Link to="/cart" className="active">
              Private Cart
            </Link>
          </div>
        </div>

        {/* MAIN SECTION */}
        <div className="cart-content">

          {/* LEFT SIDE */}
          <div className="cart-left">
            <p className="small-title">
              DARK ROYAL ELEGANCE
            </p>

            <h1>
              Curated <br />
              Luxury <br />
              Perfume
            </h1>

            <p className="desc">
              Discover an exclusive perfume experience
              crafted for elegance, prestige, and timeless
              sophistication. Every scent is selected to
              define presence, confidence, and true luxury.
            </p>

            <Link to="/" className="continue-btn">
              Explore Collection
            </Link>
          </div>

          {/* RIGHT SIDE */}
          <div className="cart-right">
            <div className="cart-box">

              <h2>Your Private Collection</h2>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              {cartItems.length === 0 ? (
                <div className="empty-cart">
                  <p>
                    Your luxury perfume collection is still empty
                  </p>

                  <Link to="/" className="shop-btn">
                    Discover Collection
                  </Link>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="cart-card"
                      >
                        {/* IMAGE */}
                        <div className="item-image">
                          {item.gambar ? (
                            <img
                              src={`http://localhost:5002/uploads/${item.gambar}`}
                              alt={item.nama}
                            />
                          ) : (
                            <img
                              src="/images/fallback.jpg"
                              alt="No image"
                            />
                          )}
                        </div>

                        {/* INFO */}
                        <div className="item-info">
                          <h3>{item.nama}</h3>
                          <p>{item.brand}</p>

                          <span>
                            Rp {item.harga?.toLocaleString('id-ID') || 0}
                          </span>
                        </div>

                        {/* QUANTITY */}
                        <div className="quantity-box">
                          <button
                            onClick={() =>
                              handleUpdateQuantity(
                                item.id,
                                item.jumlah - 1
                              )
                            }
                          >
                            −
                          </button>

                          <span>{item.jumlah}</span>

                          <button
                            onClick={() =>
                              handleUpdateQuantity(
                                item.id,
                                item.jumlah + 1
                              )
                            }
                          >
                            +
                          </button>
                        </div>

                        {/* SUBTOTAL */}
                        <div className="subtotal">
                          Rp {(item.harga * item.jumlah)
                            ?.toLocaleString('id-ID') || 0}
                        </div>

                        {/* DELETE */}
                        <button
                          className="delete-btn"
                          onClick={() =>
                            handleRemoveItem(item.id)
                          }
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* SUMMARY */}
                  <div className="summary-box">
                    <div className="total-row">
                      <span>Total Investment</span>

                      <strong>
                        Rp {calculateTotal()
                          ?.toLocaleString('id-ID') || 0}
                      </strong>
                    </div>

                    <Link
                      to="/checkout"
                      className="checkout-btn"
                    >
                      Secure Checkout
                    </Link>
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