import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllProducts } from "../api/productService";
import { API_ENDPOINTS } from '../api/axiosConfig';
import { Search, Heart, ShoppingBag, User, LogOut, ArrowRight, Plus, Minus, Bell, LogIn, Package } from 'lucide-react';
import heroImage from '../assets/windowtrain.png';
import farhamptonImg from '../assets/3BotolHMNS.jpeg';
import product1 from '../assets/product1.png';
import product2 from '../assets/product2.png';
import product3 from '../assets/product3.png';
import parfume1 from '../assets/Parfume1.svg';
import parfume2 from '../assets/Parfume2.svg';
import parfume3 from '../assets/Parfume3.svg';
import '../styles/Home.css';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');

  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [bentoVisible, setBentoVisible] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAnim, setSearchAnim] = useState(false);

  useEffect(() => {
    fetchProducts();
    if (isLoggedIn) {
      fetchCartCount();
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBentoVisible(true);
        }
      },
      { threshold: 0.1 }
    );
    
    const bentoSection = document.querySelector('.bento-section');
    if (bentoSection) {
      observer.observe(bentoSection);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (bentoSection) observer.unobserve(bentoSection);
    };
  }, [isLoggedIn]);

  const fetchCartCount = async () => {
    try {
      const { cartAPI } = await import('../api/axiosConfig');
      const response = await cartAPI.get('/cart');
      const items = response.data.keranjang || [];
      const count = items.reduce((total, item) => total + item.jumlah, 0);
      setCartCount(count);
    } catch (err) {
      console.error("Error fetching cart count:", err);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllProducts();
      setProducts(data || []);
    } catch (err) {
      console.error("ERROR:", err);
      setError("Failed to load collection.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    { q: "shipping & delivery", a: "complimentary shipping on all domestic orders. international delivery available to select regions." },
    { q: "returns & exchanges", a: "we accept returns on unopened vessels within 30 days of receipt. due to the intimate nature of fragrance, opened bottles cannot be returned." },
    { q: "sustainability", a: "our ingredients are ethically harvested and our glass vessels are crafted from recycled materials, designed to be kept forever." },
  ];

  return (
    <div className="home-container">
      {/* 1. TOP NAVBAR */}
      <nav className={`architectural-navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-left">
          <Link to="/" className="nav-brand">
            <div className="hmns-logo-small">
              <div className="h-char">
                <span className="h-bar"></span>
                H
              </div>
              <span>M</span>
              <span>N</span>
              <span>S</span>
            </div>
          </Link>
        </div>
        <div className="nav-center">
          <Link to="/" className="nav-link" style={{opacity: 0.6}}>home</Link>
          <Link to="/catalog" className="nav-link">catalog</Link>
          <Link to="/promo" className="nav-link">promo</Link>
        </div>
        <div className="nav-right">
          <div className="search-container" style={{ display: 'flex', alignItems: 'center' }}>
            {showSearch && (
              <input 
                type="text" 
                className="search-input-anim"
                placeholder="Search fragrances..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                style={{
                  border: 'none',
                  borderBottom: '1px solid var(--deep-black)',
                  background: 'transparent',
                  padding: '4px 8px',
                  marginRight: '8px',
                  outline: 'none',
                  color: 'inherit',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.85rem'
                }}
              />
            )}
            <button className={`icon-btn ${searchAnim ? 'pop-anim' : ''}`} aria-label="Search" title="Search" onClick={() => {
              setSearchAnim(true);
              setTimeout(() => setSearchAnim(false), 300);
              
              setShowSearch(!showSearch);
              if (!showSearch) {
                setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }), 100);
              } else {
                setSearchQuery('');
              }
            }}>
              <Search size={18} strokeWidth={1.5} />
            </button>
          </div>
          
          {isLoggedIn ? (
            <>
              <Link to="/notifications" className="icon-btn" aria-label="Notifications" title="Notifications">
                <Bell size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/cart" className="icon-btn cart-btn" aria-label="Cart" title="Cart">
                <ShoppingBag size={18} strokeWidth={1.5} />
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </Link>
              <Link to="/orders" className="icon-btn" aria-label="Order History" title="Riwayat Pesanan">
                <Package size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/profile" className="icon-btn" aria-label="Profile" title="Profile">
                <User size={18} strokeWidth={1.5} />
              </Link>
              <button onClick={handleLogout} className="icon-btn" aria-label="Logout" title="Logout">
                <LogOut size={18} strokeWidth={1.5} />
              </button>
            </>
          ) : (
            <>
              <Link to="/cart" className="icon-btn cart-btn" aria-label="Cart" title="Cart">
                <ShoppingBag size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/login" className="icon-btn" aria-label="Login" title="Login">
                <LogIn size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/register" className="icon-btn" aria-label="Register" title="Register">
                <User size={18} strokeWidth={1.5} />
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* 2. HERO SECTION */}
      <section className="hero-section">
        <img src={heroImage} alt="Hero" className="hero-image" />
        <div className="hero-content">
          <h1 className="hero-title">
            <span className="hero-subtitle">Elevate Everyday Living</span>
          </h1>
        </div>
      </section>

      {/* 2.5. BENTO GRID SECTION */}
      <section className={`bento-section ${bentoVisible ? 'animate' : ''}`}>
        <div className="bento-grid">
          {/* Card 1: Tall Left (1 col, 2 rows) */}
          <div className="bento-card bento-tall">
            <div className="bento-bg" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=800&auto=format&fit=crop")' }}></div>
            <span className="bento-label">best seller</span>
            <button className="bento-arrow"><ArrowRight size={16} strokeWidth={2} /></button>
          </div>

          {/* Card 2: Tall Middle (1 col, 2 rows) */}
          <div className="bento-card bento-tall">
            <div className="bento-bg" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1590736704728-f4730bb30770?q=80&w=800&auto=format&fit=crop")' }}></div>
            <span className="bento-label">men's collection</span>
            <button className="bento-arrow"><ArrowRight size={16} strokeWidth={2} /></button>
          </div>

          {/* Card 3: Wide Top Right (2 cols, 1 row) */}
          <div className="bento-card bento-wide">
            <div className="bento-bg" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=800&auto=format&fit=crop")' }}></div>
            <span className="bento-label">women's collection</span>
            <button className="bento-arrow"><ArrowRight size={16} strokeWidth={2} /></button>
          </div>

          {/* Card 4: Wide Middle Right (2 cols, 1 row) */}
          <a href="https://www.instagram.com/hmns.id/" target="_blank" rel="noopener noreferrer" className="bento-card bento-wide-white" style={{ textDecoration: 'none' }}>
            <div className="bento-bg" style={{ backgroundColor: 'var(--ivory-bg)' }}></div>
            <span className="bento-label" style={{ color: 'var(--deep-black)' }}>instagram</span>
            <button className="bento-arrow bento-arrow-green" style={{ color: 'var(--earthy-brown)' }}><ArrowRight size={16} strokeWidth={2} /></button>
          </a>
        </div>
      </section>


      {/* 3. INTRO BRAND SECTION */}
      <section className="intro-section">
        <div className="intro-top">
          <h2 className="intro-title">timeless<br />fragrances</h2>
          <div className="intro-text-wrapper">
            <p className="intro-desc">
              each mykonos creation is more than a scent. it is a dialogue between skin, architecture, and light — designed to belong, to endure, to inspire.
            </p>
            <div className="intro-meta">
              <span className="asterisk">✺</span>
              <span>collection i — france</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED STORY */}
      <section className="story-section">
        <div className="story-banner-wrapper">
          <div className="story-content">
            <span className="story-subtitle">ROOM x HMNS</span>
            <h2 className="story-title">A ROOM FULL OF IDEAS</h2>
            <div className="story-desc">
              a perfect balance of aromatic lavender, crisp lime, and warm woods. crafted to evoke the essence of timeless memories.
            </div>
          </div>
          <div className="story-image-container">
            <img
              src={farhamptonImg}
              alt="Room x HMNS Campaign"
              className="story-image"
            />
          </div>
        </div>
      </section>

      {/* 5. BEST SELLER (PRODUCTS) */}
      <section id="collection" className="products-section">
        <div className="section-header">
          <h2 className="section-title">curated<br />objects</h2>
          <Link to="/shop" className="section-link">view all artifacts</Link>
        </div>

        {loading && <p style={{ color: '#888' }}>curating collection...</p>}
        {error && <p style={{ color: '#888' }}>{error}</p>}

        <div className="product-grid">
          {products
            .filter(product => product.nama_parfum.toLowerCase().includes(searchQuery.toLowerCase()))
            .slice(0, 3).map((product, index) => {
            const fallbackImage = [product1, product2, product3][index] || "https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=400&auto=format&fit=crop";
            const imageUrl = product.gambar ? `${API_ENDPOINTS.PRODUCT}/uploads/${product.gambar}` : fallbackImage;
            return (
              <Link to={`/product/${product.id}`} key={product.id} className="editorial-card">
                <div className="card-image-wrapper">
                  <img 
                    src={imageUrl} 
                    alt={product.nama_parfum} 
                    onError={(e) => { e.target.src = fallbackImage; }} 
                  />
                </div>
                <div className="card-content">
                  <span className="card-brand">{product.brand || 'HMNS'}</span>
                  <h3 className="card-title">{product.nama_parfum}</h3>
                  <span className="card-price">rp {parseFloat(product.harga).toLocaleString('id-ID')}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 6. CATEGORY CAMPAIGNS */}
      <section className="campaign-section">
        {/* For Her */}
        <div className="campaign-block">
          <div className="campaign-image">
            <img src="https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=1887&auto=format&fit=crop" alt="For Her" />
          </div>
          <div className="campaign-info">
            <span className="campaign-label">01 — for her</span>
            <h2 className="campaign-title">floral<br />symphony</h2>
            <p className="campaign-desc">a delicate balance of blooming jasmine and rare orchids, wrapped in a warm embrace of vanilla. an ode to modern femininity and grace.</p>
            <Link to="/category/women" className="campaign-btn">explore collection</Link>
          </div>
        </div>

        {/* For Him */}
        <div className="campaign-block reverse">
          <div className="campaign-image">
            <img src="https://images.unsplash.com/photo-1590736704728-f4730bb30770?q=80&w=2070&auto=format&fit=crop" alt="For Him" />
          </div>
          <div className="campaign-info">
            <span className="campaign-label">02 — for him</span>
            <h2 className="campaign-title">noir<br />intense</h2>
            <p className="campaign-desc">bold, unapologetic, and fiercely refined. notes of smoky oud, aged leather, and spicy cardamom define the structural foundation of the modern gentleman.</p>
            <Link to="/category/men" className="campaign-btn">explore collection</Link>
          </div>
        </div>
      </section>

      {/* 7. FRAGRANCE NOTES */}
      <section className="notes-section">
        <div className="notes-container">
          <div className="notes-header">
            <h2>olfactory<br />blueprint</h2>
          </div>
          <div className="notes-list">
            <div className="note-item">
              <div className="note-label"><span>madagascan vanilla</span> <span>40%</span></div>
              <div className="note-bar-bg"><div className="note-bar-fill" style={{ width: '40%' }}></div></div>
            </div>
            <div className="note-item">
              <div className="note-label"><span>oud wood</span> <span>30%</span></div>
              <div className="note-bar-bg"><div className="note-bar-fill" style={{ width: '30%' }}></div></div>
            </div>
            <div className="note-item">
              <div className="note-label"><span>bulgarian rose</span> <span>20%</span></div>
              <div className="note-bar-bg"><div className="note-bar-fill" style={{ width: '20%' }}></div></div>
            </div>
            <div className="note-item">
              <div className="note-label"><span>ambergris</span> <span>10%</span></div>
              <div className="note-bar-bg"><div className="note-bar-fill" style={{ width: '10%' }}></div></div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="faq-section">
        <h2 className="faq-title">inquiries</h2>
        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div key={index} className={`faq-item ${openFaq === index ? 'open' : ''}`} onClick={() => toggleFaq(index)}>
              <div className="faq-question">
                {faq.q}
                <span className="faq-icon">{openFaq === index ? '−' : '+'}</span>
              </div>
              <div className="faq-answer">
                <div className="faq-answer-inner">
                  {faq.a}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="editorial-footer">
        <div className="footer-top">
          <div className="footer-col">
            <h3>HMNS</h3>
            <form className="newsletter-form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="join our journal" required />
              <button type="submit">→</button>
            </form>
          </div>
          <div className="footer-col">
            <h3>collection</h3>
            <ul className="footer-links">
              <li><Link to="/shop">all fragrances</Link></li>
              <li><Link to="/category/women">for her</Link></li>
              <li><Link to="/category/men">for him</Link></li>
              <li><Link to="/category/unisex">unisex</Link></li>
              <li><Link to="/discovery">discovery set</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h3>house</h3>
            <ul className="footer-links">
              <li><Link to="/about">atelier</Link></li>
              <li><Link to="/ingredients">materials</Link></li>
              <li><Link to="/contact">contact</Link></li>
              <li><Link to="/faq">faq</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="copyright">
            © {new Date().getFullYear()} HMNS parfum. all rights reserved.
          </div>
          <div className="footer-socials">
            <a href="https://instagram.com">instagram</a>
            <a href="https://pinterest.com">pinterest</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;