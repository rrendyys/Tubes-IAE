import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllProducts, searchProducts } from "../api/productService";
import '../styles/Home.css';
import ProductMenu from '../components/ProductMenu';

import heroBg from '../assets/hero_bg.png';
import productCardImg from '../assets/product_card.png';
import videoThumb from '../assets/video_thumb.png';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    brand: '',
    kategori: '',
    minPrice: '',
    maxPrice: '',
    q: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, []);

const fetchProducts = async (params = null) => {
  setLoading(true);
  setError(null);

  try {
    const data = params ? await searchProducts(params) : await getAllProducts();
    console.log("DATA:", data);

    setProducts(data || []);
  } catch (err) {
    console.error("ERROR:", err);
    setError("Gagal memuat produk");
  } finally {
    setLoading(false);
  }
};

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = Object.fromEntries(
      Object.entries(filters).filter(([_, value]) => value !== '')
    );
    fetchProducts(params);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const isLoggedIn = !!localStorage.getItem('token');
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  return (
    <div className="home-container">
      {/* Hero Section */}
      <div className="hero-section" style={{ backgroundImage: `url(${heroBg})` }}>
        <nav className="hero-navbar">
           <div className="nav-logo">PERFUME-MODE</div>
           <div className="nav-center-pills">
              <Link to="#new" className="pill-link">Terbaru</Link>
              <Link to="#products" className="pill-link active-pill">Produk</Link>
              <Link to="#sale" className="pill-link">Diskon</Link>
           </div>
           <div className="nav-right-pills">
              <Link to="/support" className="pill-link">Bantuan</Link>
              <Link to="/cart" className="pill-link cart-pill">Keranjang <span className="cart-badge">7</span></Link>
              {isLoggedIn ? (
                 <button onClick={handleLogout} className="pill-link logout-pill">Logout</button>
              ) : (
                 <Link to="/login" className="pill-link">Login</Link>
              )}
           </div>
        </nav>
        
        <div className="hero-content-wrapper">
           <h1 className="hero-title">Unique beauty<br/>experience</h1>
           
           <p className="hero-subtitle-top">
             Lini parfum kami diciptakan untuk mereka yang menghargai individualitas.<br/>
             Setiap aroma adalah harmoni nada-nada istimewa yang menekankan gaya dan suasana hati Anda.
           </p>
           
           <button className="btn-catalog">Lihat Katalog</button>
           
           <p className="hero-subtitle-bottom">
             Kami hanya menggunakan bahan-bahan alami dan teknologi terdepan untuk menciptakan parfum yang bertahan sepanjang hari bersama Anda.
           </p>
           
           <div className="hero-cards">
              {/* Glassmorphism Card */}
              <div className="hero-card glass-card">
                 <h3>Desert Breeze</h3>
                 <p>Ini adalah pilihan bagi mereka yang berjuang untuk kesempurnaan</p>
                 <div className="price">Rp 2.449.000</div>
              </div>
              
              {/* Solid White Card */}
              <div className="hero-card solid-card">
                 <img src={productCardImg} alt="Desert Breeze" className="card-product-img"/>
                 <div className="card-arrow">↗</div>
              </div>
              
              {/* Video Thumbnail Card */}
              <div className="hero-card video-card">
                 <img src={videoThumb} alt="Video Thumbnail" className="card-video-img"/>
                 <div className="play-btn">▶</div>
              </div>
           </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="filter-section">
        <h2>Filter Produk</h2>
        <form onSubmit={handleSearch} className="filter-form">
          <input
            type="text"
            name="q"
            placeholder="Cari produk..."
            value={filters.q}
            onChange={handleFilterChange}
          />
          <input
            type="text"
            name="brand"
            placeholder="Brand"
            value={filters.brand}
            onChange={handleFilterChange}
          />
          <input
            type="text"
            name="kategori"
            placeholder="Kategori"
            value={filters.kategori}
            onChange={handleFilterChange}
          />
          <input
            type="number"
            name="minPrice"
            placeholder="Harga Min"
            value={filters.minPrice}
            onChange={handleFilterChange}
          />
          <input
            type="number"
            name="maxPrice"
            placeholder="Harga Max"
            value={filters.maxPrice}
            onChange={handleFilterChange}
          />
          <button type="submit">Cari</button>
        </form>
      </div>

      {/* Products Section */}
      <div className="home-content">
        <h2>Produk Parfum</h2>

        {loading && <p className="loading">Memuat produk...</p>}
        {error && <p className="error">{error}</p>}

        {!loading && products.length === 0 && (
          <p className="no-products">Tidak ada produk yang ditemukan</p>
        )}

        <div className="products-grid">
          {products.map(product => (
            <div key={product.id} className="product-card">
              {product.gambar && (
                <img
                  src={`http://localhost:5002/uploads/${product.gambar}`}
                  alt={product.nama_parfum}
                  className="product-image"
                />
              )}
              <div className="product-info">
                <h3>{product.nama_parfum}</h3>
                <p className="brand">{product.brand}</p>
                <p className="kategori">{product.kategori}</p>
                <p className="harga">Rp {parseFloat(product.harga).toLocaleString('id-ID') || 0}</p>
                <p className="deskripsi">{product.deskripsi}</p>
                <Link
                  to={`/product/${product.id}`}
                  className="detail-btn"
                >
                  Lihat Detail
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
