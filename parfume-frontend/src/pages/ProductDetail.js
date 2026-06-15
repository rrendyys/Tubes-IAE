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

  useEffect(() => {
    fetchProductDetail();
  }, [id]);

  const fetchProductDetail = async () => {
    try {
      setLoading(true);
      const res = await productAPI.get(`/products/${id}`);
      // Backend returns product directly
      const productData = res.data;
      setProduct(productData);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Gagal memuat produk');
    } finally {
      setLoading(false);
    }
  };

  /* 🔥 NORMALIZE NOTES (TOTAL 100%) */
  const normalizeNotes = (notes) => {
    if (!notes || notes.length === 0) return [];

    const total = notes.reduce((sum, n) => sum + n.percent, 0);

    let normalized = notes.map(n => ({
      ...n,
      percent: (n.percent / total) * 100
    }));

    let rounded = normalized.map(n => ({
      ...n,
      percent: Math.round(n.percent)
    }));

    let diff = 100 - rounded.reduce((sum, n) => sum + n.percent, 0);

    if (diff !== 0 && rounded.length > 0) {
      rounded[0].percent += diff;
    }

    return rounded.sort((a, b) => b.percent - a.percent);
  };

  const handleAddToCart = async () => {
    if (!isLoggedIn) return navigate('/login');

    setAddingToCart(true);
    setError('');
    setSuccess('');

    try {
      await cartAPI.post('/cart/add', {
        produk_id: product.id,
        jumlah: quantity
      });

      setSuccess('Berhasil ditambahkan ke keranjang!');
      setTimeout(() => navigate('/cart'), 1200);

    } catch (err) {
      console.error(err);
      setError('Gagal menambahkan ke keranjang');
    } finally {
      setAddingToCart(false);
    }
  };

  /* 🔥 LOADING STATE */
  if (loading) {
    return <div className="loading">Loading product...</div>;
  }

  if (!product) {
    return <div className="error">Produk tidak ditemukan</div>;
  }

  /* 🔥 DEFAULT NOTES */
  const notes = normalizeNotes(product.notes || [
    { name: "Woody", percent: 40 },
    { name: "Amber", percent: 30 },
    { name: "Rose", percent: 20 },
    { name: "Oud", percent: 10 }
  ]);

  return (
    <div className="product-detail-container">

      <Link to="/" className="back-link">← Back</Link>

      <div className="product-detail">

        {/* IMAGE */}
        <div className="product-image-section">
          <img
            src={
              product.gambar
                ? `http://localhost:5002/uploads/${product.gambar}`
                : "/images/fallback.jpg"   // 🔥 fallback kalau gambar kosong
            }
            alt={product.nama_parfum}
            className="product-detail-image"
            onError={(e) => {
              e.target.src = "/images/fallback.jpg";
            }}
          />
        </div>

        {/* INFO */}
        <div className="product-info-section">

          <p className="small-title">{product.nama_parfum?.toUpperCase()}</p>

          <h1>{product.nama_parfum}</h1>

          <div className="product-meta">
            <p><strong>Brand:</strong> {product.brand}</p>
            <p><strong>Category:</strong> {product.kategori}</p>
            <p><strong>Stock:</strong> {product.stok}</p>
          </div>

          <p className="product-deskripsi">
            {product.deskripsi}
          </p>

          {/* 🔥 NOTES */}
          <div className="fragrance-notes">

            <h4>Main Accords</h4>

            <div className="accords-list">

              {notes.map((n, i) => (
                <div key={i} className="accord-item">

                  <div className="accord-header">
                    <span>{n.name}</span>
                    <span>{n.percent}%</span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${n.percent}%` }}
                    ></div>
                  </div>

                </div>
              ))}

            </div>
          </div>

          {/* PRICE */}
          <div className="product-price">
            <h2>Rp {product.harga?.toLocaleString('id-ID')}</h2>
          </div>

          {/* ALERT */}
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          {/* QUANTITY */}
          <div className="quantity-controls">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
            <input value={quantity} readOnly />
            <button onClick={() => setQuantity(quantity + 1)}>+</button>
          </div>

          {/* BUTTON */}
          <button
            onClick={handleAddToCart}
            className="add-to-cart-btn"
            disabled={addingToCart}
          >
            {addingToCart ? "Adding..." : "Add to Luxury Cart"}
          </button>

        </div>
      </div>
    </div>
  );
};

export default ProductDetail;