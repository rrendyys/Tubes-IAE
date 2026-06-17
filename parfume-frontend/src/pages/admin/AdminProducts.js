import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllProducts, deleteProduct } from '../../api/productService';
import { API_ENDPOINTS } from '../../api/axiosConfig';
import '../../styles/Admin.css';

const AdminProducts = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await getAllProducts();
      setProducts(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteProduct(id);
        fetchProducts(); // Refresh
      } catch (err) {
        alert("Failed to delete product");
      }
    }
  };

  const totalStock = products.reduce((sum, item) => sum + (item.stok || 0), 0);
  const uniqueCategories = [...new Set(products.map(p => p.kategori).filter(Boolean))];

  return (
    <div className="eduka-dashboard">
      <div className="admin-welcome" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Products Management 📦</h1>
          <p>Kelola semua katalog parfum dan stok toko Anda.</p>
        </div>
        <button className="admin-btn-primary" onClick={() => navigate('/admin/products/new')}>+ Add New Product</button>
      </div>
      <div className="dashboard-stats-gradient" style={{ marginBottom: '2rem' }}>
        <div className="stat-card-gradient card-products">
          <div className="card-gradient-content">
            <h4>Total Products</h4>
            <h2>{products.length}</h2>
            <p className="card-gradient-sub">Produk terdaftar</p>
          </div>
          <div className="card-gradient-icon">📦</div>
        </div>

        <div className="stat-card-gradient card-users">
          <div className="card-gradient-content">
            <h4>Categories</h4>
            <h2>{uniqueCategories.length}</h2>
            <p className="card-gradient-sub">Varian aroma</p>
          </div>
          <div className="card-gradient-icon">🏷️</div>
        </div>

        <div className="stat-card-gradient card-orders">
          <div className="card-gradient-content">
            <h4>Total Stock</h4>
            <h2>{totalStock.toLocaleString('id-ID')}</h2>
            <p className="card-gradient-sub">Unit tersedia</p>
          </div>
          <div className="card-gradient-icon">📊</div>
        </div>

        <div className="stat-card-gradient card-revenue">
          <div className="card-gradient-content">
            <h4>Status</h4>
            <h2>Active</h2>
            <p className="card-gradient-sub">Sinkronisasi on</p>
          </div>
          <div className="card-gradient-icon">✅</div>
        </div>
      </div>
      
      {loading ? (
        <div className="admin-loading">Loading products...</div>
      ) : (
        <div className="eduka-chart-card-light" style={{ padding: '1.5rem 2rem' }}>
          <div className="eduka-card-header" style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(22, 36, 37, 0.05)' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '1.25rem', color: 'var(--admin-deep-black)' }}>Daftar Produk</h3>
          </div>
          <div>
            {products.length === 0 ? (
              <div className="no-data-msg">Belum ada produk yang ditambahkan.</div>
            ) : (
              <table className="admin-table" style={{ boxShadow: 'none', border: 'none', background: 'transparent' }}>
                <thead>
                  <tr>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Product</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Brand</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Category</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Price</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)' }}>Stock</th>
                    <th style={{ background: 'transparent', borderBottom: '1px solid var(--admin-border)', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td style={{ background: 'transparent' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img 
                            src={`${API_ENDPOINTS.PRODUCT}/uploads/${p.gambar}`} 
                            alt={p.nama_parfum} 
                            style={{ 
                              width: '40px', 
                              height: '40px', 
                              borderRadius: '8px', 
                              objectFit: 'cover',
                              background: '#f5f5f3'
                            }} 
                            onError={(e) => { e.target.src = "/images/fallback.jpg"; }}
                          />
                          <div>
                            <strong style={{ fontSize: '0.95rem', color: '#162425', display: 'block' }}>{p.nama_parfum}</strong>
                            <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>ID: #{p.id}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: '#6B7280', background: 'transparent' }}>{p.brand}</td>
                      <td style={{ background: 'transparent' }}>
                        <span className="badge badge-secondary">
                          {p.kategori || '-'}
                        </span>
                      </td>
                      <td style={{ background: 'transparent' }}>
                        <strong style={{ color: '#C25B36' }}>Rp {p.harga.toLocaleString('id-ID')}</strong>
                      </td>
                      <td style={{ background: 'transparent' }}>
                        <span style={{ 
                          color: p.stok > 10 ? '#10B981' : (p.stok > 0 ? '#F59E0B' : '#EF4444'),
                          fontWeight: '600'
                        }}>
                          {p.stok} pcs
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', background: 'transparent' }}>
                        <button className="admin-btn-edit" onClick={() => navigate('/admin/products/edit/' + p.id)}>Edit</button>
                        <button className="admin-btn-delete" onClick={() => handleDelete(p.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
