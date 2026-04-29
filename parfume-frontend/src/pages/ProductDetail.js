import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productAPI, cartAPI } from '../api/axiosConfig';
import '../styles/ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);

  const isLoggedIn = !!localStorage.getItem('token');
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  useEffect(() => {
    fetchProductDetail();
  }, [id]);

  const fetchProductDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await productAPI.get(`/products/${id}`);
      setProduct(response.data.produk || response.data);
    } catch (err) {
      console.error('Error fetching product:', err);
      setError(err.response?.data?.message || 'Gagal memuat detail produk');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      alert('Silakan login terlebih dahulu');
      navigate('/login');
      return;
    }

    setAddingToCart(true);
    setError('');
    setSuccess('');

    try {
      await cartAPI.post('/cart/add', {
        produk_id: product.id,
        jumlah: quantity
      });
      setSuccess('Produk berhasil ditambahkan ke keranjang!');
      setQuantity(1);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error adding to cart:', err);
      setError(err.response?.data?.message || 'Gagal menambahkan ke keranjang');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) return <div className="loading">Memuat detail produk...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!product) return <div className="error">Produk tidak ditemukan</div>;

  return (
    <div className="product-detail-container">
      <Link to="/" className="back-link">← Kembali ke Beranda</Link>

      <div className="product-detail">
        <div className="product-image-section">
          {product.gambar && (
            <img
              src={`http://localhost:5002${product.gambar}`}
              alt={product.nama}
              className="product-detail-image"
            />
          )}
        </div>

        <div className="product-info-section">
          <h1>{product.nama}</h1>

          <div className="product-meta">
            <p><strong>Brand:</strong> {product.brand}</p>
            <p><strong>Kategori:</strong> {product.kategori}</p>
            <p><strong>Stok:</strong> {product.stok || 0}</p>
          </div>

          <p className="product-deskripsi">{product.deskripsi}</p>

          <div className="product-price">
            <h2>Rp {product.harga?.toLocaleString('id-ID') || 0}</h2>
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          {isLoggedIn && (
            <div className="add-to-cart-section">
              <div className="quantity-selector">
                <label htmlFor="quantity">Jumlah:</label>
                <div className="quantity-controls">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="qty-btn"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    min="1"
                    className="qty-input"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="qty-btn"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={addingToCart || product.stok === 0}
                className="add-to-cart-btn"
              >
                {addingToCart ? 'Menambahkan...' : '🛒 Tambah ke Keranjang'}
              </button>

              <Link to="/cart" className="view-cart-btn">
                Lihat Keranjang
              </Link>
            </div>
          )}

          {!isLoggedIn && (
            <div className="login-prompt">
              <p>Silakan <Link to="/login">login</Link> untuk membeli produk ini</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
