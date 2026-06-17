import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllProducts } from '../api/productService';
import { ShoppingBag, Box, Truck, RefreshCw, LogIn, User, LogOut, Bell, Search, ArrowRight } from 'lucide-react';
import { API_ENDPOINTS } from '../api/axiosConfig';
import '../styles/Catalog.css';

const Catalog = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');
  
  // Filters State
  const [filters, setFilters] = useState({
    price: [],
    rating: []
  });

  useEffect(() => {
    fetchProducts();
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

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await getAllProducts();
      // Mock ratings for demo since backend might not have it
      const dataWithRating = data.map(p => ({
        ...p,
        rating: p.rating || (Math.floor(Math.random() * 2) + 4) // 4 or 5
      }));
      setProducts(dataWithRating || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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

  const handleFilterChange = (category, value) => {
    setFilters(prev => {
      const current = prev[category];
      if (current.includes(value)) {
        return { ...prev, [category]: current.filter(item => item !== value) };
      } else {
        return { ...prev, [category]: [...current, value] };
      }
    });
  };

  // Helper to check if a product matches a filter
  const matchesFilter = (product) => {
    // 1. Price Filter
    let priceMatch = true;
    if (filters.price.length > 0) {
      const price = parseFloat(product.harga);
      priceMatch = filters.price.some(range => {
        if (range === '0-500') return price <= 500000;
        if (range === '500-1000') return price > 500000 && price <= 1000000;
        if (range === '1000+') return price > 1000000;
        return false;
      });
    }

    // 2. Rating Filter
    let ratingMatch = true;
    if (filters.rating.length > 0) {
      ratingMatch = filters.rating.some(r => {
        if (r === '4+') return product.rating >= 4;
        return false;
      });
    }

    return priceMatch && ratingMatch;
  };

  const filteredProducts = products.filter(matchesFilter);

  // Helper to assign a random chip for visual flair
  const getChip = (index) => {
    const chips = ['Best Sale', 'Top Rated', 'Best Price'];
    return chips[index % chips.length];
  };

  return (
    <div className="catalog-page">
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
          <Link to="/catalog" className="nav-link" style={{opacity: 0.6}}>catalog</Link>
          <Link to="/promo" className="nav-link">promo</Link>
        </div>
        <div className="nav-right">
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
                <LogIn size={18} strokeWidth={1.5} />
              </Link>
              <Link to="/register" className="icon-btn" aria-label="Register">
                <User size={18} strokeWidth={1.5} />
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="catalog-hero">
        <img 
          src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=2000&auto=format&fit=crop" 
          alt="Fragrance Collection" 
          className="catalog-hero-bg"
        />
        <div className="catalog-hero-content">
          <h1 className="catalog-hero-title">Find The Perfect Fragrance To Complete Your Aura</h1>
          <p className="catalog-hero-subtitle">We specialize in curating high-quality, unforgettable fragrances, each note reflecting our unique aesthetic.</p>
          <button className="catalog-hero-btn" onClick={() => document.getElementById('collection').scrollIntoView({ behavior: 'smooth' })}>Shop Now</button>
        </div>
      </section>

      {/* BENTO RECOMMENDATION SECTION */}
      <section className="bento-recommendation-section">
        <div className="bento-header">
          <h2 className="bento-title">Most Recommend Product For You</h2>
          <p className="bento-subtitle">Discover top-recommended fragrances tailored to your style and needs.</p>
        </div>
        <div className="bento-grid-catalog">
          {/* Men (Large Left) */}
          <Link to="/category/men" className="bento-item bento-item-large">
            <img src="https://images.unsplash.com/photo-1590736704728-f4730bb30770?q=80&w=800&auto=format&fit=crop" alt="Men's Fragrance" className="bento-item-bg" />
            <div className="bento-item-content">
              <h3 className="bento-item-title">Men's Collection</h3>
              <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
            </div>
          </Link>
          
          {/* Women (Top Right) */}
          <Link to="/category/women" className="bento-item bento-item-small">
            <img src="https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=800&auto=format&fit=crop" alt="Women's Fragrance" className="bento-item-bg" />
            <div className="bento-item-content">
              <h3 className="bento-item-title">Women's Collection</h3>
              <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
            </div>
          </Link>
          
          {/* Unisex (Bottom Right) */}
          <Link to="/category/unisex" className="bento-item bento-item-small">
            <img src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop" alt="Unisex Fragrance" className="bento-item-bg" />
            <div className="bento-item-content">
              <h3 className="bento-item-title">Unisex Collection</h3>
              <span className="bento-item-btn">View all products <ArrowRight size={14} /></span>
            </div>
          </Link>
        </div>
      </section>

      {/* MAIN CATALOG */}
      <section id="collection" className="catalog-content-section">
        <div className="catalog-section-header">
          <h2 className="catalog-section-title">Our Collections</h2>
          <p className="catalog-section-subtitle">These fragrances are crafted using ingredients sourced from responsibly certified forests and fields.</p>
        </div>

        <div className="catalog-container">
          {/* SIDEBAR FILTER */}
          <aside className="catalog-sidebar">
            <div className="filter-section">
              <h3 className="filter-title">Price</h3>
              <div className="filter-options">
                {[
                  { label: '0 - 500K', value: '0-500' },
                  { label: '500K - 1JT', value: '500-1000' },
                  { label: '1JT+', value: '1000+' }
                ].map(p => (
                  <label key={p.value} className="filter-label">
                    <input 
                      type="checkbox" 
                      className="filter-checkbox"
                      checked={filters.price.includes(p.value)}
                      onChange={() => handleFilterChange('price', p.value)}
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-section">
              <h3 className="filter-title">Rating</h3>
              <div className="filter-options">
                <label className="filter-label">
                  <input 
                    type="checkbox" 
                    className="filter-checkbox"
                    checked={filters.rating.includes('4+')}
                    onChange={() => handleFilterChange('rating', '4+')}
                  />
                  4+ Stars
                </label>
              </div>
            </div>
          </aside>

          {/* PRODUCT GRID */}
          <main className="catalog-main">
            {loading ? (
              <p>Curating collection...</p>
            ) : filteredProducts.length > 0 ? (
              <div className="catalog-grid">
                {filteredProducts.map((product, index) => (
                  <Link to={`/product/${product.id}`} key={product.id} className="product-card-modern">
                    <div className="product-image-container">
                      <div className="product-chips">
                        <span className="chip">{getChip(index)}</span>
                        {/* Optional color dots could go here */}
                      </div>
                      <img 
                        src={product.gambar ? `${API_ENDPOINTS.PRODUCT}/uploads/${product.gambar}` : "https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=400&auto=format&fit=crop"} 
                        alt={product.nama_parfum} 
                        onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=400&auto=format&fit=crop"; }}
                      />
                    </div>
                    <div className="product-details">
                      <span className="product-brand">{product.brand || 'HMNS'}</span>
                      <h3 className="product-name">{product.nama_parfum}</h3>
                      <div className="product-price">Rp {parseFloat(product.harga).toLocaleString('id-ID')}</div>
                      
                      <div className="add-to-cart-btn" onClick={(e) => {
                        e.preventDefault(); // Prevent navigating to product page
                        navigate(`/product/${product.id}`); // Navigate or add to cart directly if API exists
                      }}>
                        <ShoppingBag size={18} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="no-results">
                <p>No fragrances match your selected criteria.</p>
              </div>
            )}
          </main>
        </div>
      </section>

      {/* BENEFITS SECTION (What We Can Offer You) */}
      <section className="benefits-section">
        <h2 className="benefits-title">What We Can Offer You</h2>
        <p className="benefits-subtitle">High-quality, stylish, and functional fragrance designs to elevate your space with comfort and elegance.</p>
        
        <div className="benefits-grid">
          <div className="benefit-card">
            <Box size={40} className="benefit-icon" strokeWidth={1.5} />
            <h3 className="benefit-title">Made Your Order</h3>
            <p className="benefit-desc">All pieces made to order for you</p>
          </div>
          <div className="benefit-card">
            <Truck size={40} className="benefit-icon" strokeWidth={1.5} />
            <h3 className="benefit-title">Free Delivery</h3>
            <p className="benefit-desc">Free delivery for order worldwide</p>
          </div>
          <div className="benefit-card">
            <RefreshCw size={40} className="benefit-icon" strokeWidth={1.5} />
            <h3 className="benefit-title">Free Exchange</h3>
            <p className="benefit-desc">Free exchange on all products</p>
          </div>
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

export default Catalog;
