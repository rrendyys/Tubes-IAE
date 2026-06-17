import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, User, LogOut, Bell, Search, ArrowRight, Copy, CheckCircle } from 'lucide-react';
import '../styles/Promo.css';
import '../styles/Home.css'; // For navbar/footer shared styles

const Promo = () => {
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAnim, setSearchAnim] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);
  
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    if (isLoggedIn) {
      fetchCartCount();
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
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

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const copyToClipboard = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 3000);
  };

  const promos = [
    {
      id: 1,
      title: 'Summer Splash Sale',
      desc: 'Get 20% off on all floral and citrus collections. Perfect for the sunny days ahead.',
      code: 'SUMMER20',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop',
      badge: 'Limited Time'
    },
    {
      id: 2,
      title: 'Buy 1 Get 1 Free (Discovery Set)',
      desc: 'Explore our signature scents. Buy one discovery set, and share another with a friend for free.',
      code: 'DISCOVER24',
      image: 'https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=800&auto=format&fit=crop',
      badge: 'BOGO'
    },
    {
      id: 3,
      title: 'Free Shipping Worldwide',
      desc: 'No minimum purchase required. Elevate your everyday living with our fragrances delivered directly to your door.',
      code: 'FREESHIP',
      image: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=800&auto=format&fit=crop',
      badge: 'Special Offer'
    },
    {
      id: 4,
      title: 'Member Exclusive: 15% Off',
      desc: 'Join our journal and register to unlock 15% off your first full-sized bottle purchase.',
      code: 'HMNSNEW',
      image: 'https://images.unsplash.com/photo-1590736704728-f4730bb30770?q=80&w=800&auto=format&fit=crop',
      badge: 'Members Only'
    }
  ];

  return (
    <div className="promo-page">
      {/* NAVBAR */}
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
          <Link to="/" className="nav-link">home</Link>
          <Link to="/catalog" className="nav-link">catalog</Link>
          <Link to="/promo" className="nav-link" style={{opacity: 0.6}}>promo</Link>
        </div>
        <div className="nav-right">
          {/* Using identical right nav logic from Home/Catalog for consistency */}
          {isLoggedIn ? (
            <>
              <Link to="/notifications" className="icon-btn" aria-label="Notifications">
                <Bell size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/cart" className="icon-btn cart-btn" aria-label="Cart">
                <ShoppingBag size={18} strokeWidth={1.5} />
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </Link>
              <Link to="/profile" className="icon-btn" aria-label="Profile">
                <User size={18} strokeWidth={1.5} />
              </Link>
              <button onClick={handleLogout} className="icon-btn" aria-label="Logout">
                <LogOut size={18} strokeWidth={1.5} />
              </button>
            </>
          ) : (
            <>
              <Link to="/cart" className="icon-btn cart-btn" aria-label="Cart">
                <ShoppingBag size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/login" className="icon-btn" aria-label="Login">
                <User size={18} strokeWidth={1.5} />
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="promo-hero">
        <img 
          src="https://images.unsplash.com/photo-1608501821300-4f99e58b4fac?q=80&w=2000&auto=format&fit=crop" 
          alt="Promotions" 
          className="promo-hero-bg"
        />
        <div className="promo-hero-content">
          <h1 className="promo-hero-title">Exclusive Offers</h1>
          <p className="promo-hero-subtitle">elevate your collection with our curated promotions</p>
        </div>
      </section>

      {/* PROMO GRID */}
      <section className="promo-grid-container">
        <h2 className="promo-section-title">Current Campaigns</h2>
        <div className="promo-grid">
          {promos.map(promo => (
            <div className="promo-card" key={promo.id}>
              {promo.badge && <span className="promo-badge">{promo.badge}</span>}
              <div className="promo-image-container">
                <img src={promo.image} alt={promo.title} className="promo-image" />
              </div>
              <div className="promo-content">
                <h3 className="promo-title">{promo.title}</h3>
                <p className="promo-desc">{promo.desc}</p>
                <div className="promo-footer">
                  <div className="promo-code-container">
                    <span className="promo-code-label">Use Code</span>
                    <span className="promo-code">{promo.code}</span>
                  </div>
                  <button 
                    className="promo-btn"
                    onClick={() => copyToClipboard(promo.code)}
                  >
                    {copiedCode === promo.code ? (
                      <><CheckCircle size={16} color="green" /> Copied</>
                    ) : (
                      <><Copy size={16} /> Copy</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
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
              <li><Link to="/catalog">all fragrances</Link></li>
              <li><Link to="/category/women">for her</Link></li>
              <li><Link to="/category/men">for him</Link></li>
              <li><Link to="/category/unisex">unisex</Link></li>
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

export default Promo;
