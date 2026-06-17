import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAllProducts, createProduct, updateProduct } from '../../api/productService';

const AdminProductForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    nama_parfum: '',
    brand: 'HMNS',
    kategori: '',
    harga: '',
    stok: '',
    deskripsi: '',
    gambar: null
  });

  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    if (isEditing) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const data = await getAllProducts();
      const product = data.find(p => p.id === parseInt(id));
      
      if (product) {
        setFormData({
          nama_parfum: product.nama_parfum,
          brand: product.brand || 'HMNS',
          kategori: product.kategori || '',
          harga: product.harga,
          stok: product.stok,
          deskripsi: product.deskripsi || '',
          gambar: null // We don't load the file blob, just keep existing URL if possible
        });
        
        if (product.gambar) {
          setPreviewImage(`http://localhost:5000${product.gambar}`);
        }
      } else {
        alert('Produk tidak ditemukan');
        navigate('/admin/products');
      }
    } catch (err) {
      console.error("Failed to fetch product:", err);
      alert('Gagal mengambil data produk');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, gambar: file }));
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    const data = new FormData();
    data.append('nama_parfum', formData.nama_parfum);
    data.append('brand', formData.brand);
    data.append('kategori', formData.kategori);
    data.append('harga', formData.harga);
    data.append('stok', formData.stok);
    data.append('deskripsi', formData.deskripsi);
    if (formData.gambar) {
      data.append('gambar', formData.gambar);
    }

    try {
      if (isEditing) {
        await updateProduct(id, data);
        alert('Produk berhasil diperbarui!');
      } else {
        await createProduct(data);
        alert('Produk berhasil ditambahkan!');
      }
      navigate('/admin/products');
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat menyimpan produk.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="admin-loading">Memuat data produk...</div>;
  }

  return (
    <div className="product-form-page">
      <div className="product-form-header-bar">
        <div className="back-btn-icon" onClick={() => navigate('/admin/products')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </div>
        <h2>{isEditing ? 'Edit Product' : 'Add New Product'}</h2>
      </div>

      <form onSubmit={handleSave} className="product-form-grid">
        
        {/* LEFT COLUMN */}
        <div className="form-column-left">
          
          <div className="form-section-card">
            <h3>Description</h3>
            
            <div className="form-field-group">
              <label>Product Name</label>
              <input 
                type="text" 
                name="nama_parfum" 
                value={formData.nama_parfum} 
                onChange={handleChange} 
                placeholder="e.g. HMNS Farhampton" 
                required 
              />
            </div>

            <div className="form-field-group">
              <label>Business Description</label>
              <textarea 
                name="deskripsi" 
                value={formData.deskripsi} 
                onChange={handleChange} 
                placeholder="Write a detailed description of the perfume notes, ingredients, and story..."
              ></textarea>
            </div>
          </div>

          <div className="form-section-card">
            <h3>Category & Inventory</h3>
            
            <div className="form-row-2">
              <div className="form-field-group">
                <label>Product Category</label>
                <select name="kategori" value={formData.kategori} onChange={handleChange} required>
                  <option value="">Select Category</option>
                  <option value="Fruity">Fruity</option>
                  <option value="Woody">Woody</option>
                  <option value="Floral">Floral</option>
                  <option value="Citrus">Citrus</option>
                  <option value="Musk">Musk</option>
                  <option value="Oriental">Oriental</option>
                </select>
              </div>

              <div className="form-field-group">
                <label>Brand</label>
                <select name="brand" value={formData.brand} onChange={handleChange}>
                  <option value="HMNS">HMNS</option>
                  <option value="Saff & Co">Saff & Co</option>
                  <option value="Oullu">Oullu</option>
                </select>
              </div>
            </div>

            <div className="form-row-2" style={{ marginTop: '1.5rem' }}>
              <div className="form-field-group">
                <label>Quantity in Stock</label>
                <input 
                  type="number" 
                  name="stok" 
                  value={formData.stok} 
                  onChange={handleChange} 
                  placeholder="0" 
                  min="0"
                  required 
                />
              </div>

              <div className="form-field-group">
                <label>SKU (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. PRD-F-01" 
                />
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN */}
        <div className="form-column-right">
          
          <div className="form-section-card">
            <h3>Product Images</h3>
            
            <label htmlFor="product-image-upload" className="image-upload-dashed">
              <div className="upload-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 16l-4-4-4 4"></path>
                  <path d="M12 12v9"></path>
                  <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
                  <path d="M16 16l-4-4-4 4"></path>
                </svg>
              </div>
              <p className="upload-main-text">Choose a file or drag & drop it here.</p>
              <p className="upload-sub-text">JPEG, PNG, PDF, and MP4 formats, up to 50 MB.</p>
              <div className="browse-file-btn">Browse File</div>
              <input 
                id="product-image-upload"
                type="file" 
                name="gambar" 
                onChange={handleFileChange} 
                accept="image/*"
                style={{ display: 'none' }}
              />
            </label>

            {previewImage && (
              <div style={{ marginTop: '1rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E5E7EB' }}>
                <img src={previewImage} alt="Preview" style={{ width: '100%', height: 'auto', display: 'block' }} />
              </div>
            )}
          </div>

          <div className="form-section-card">
            <h3>Pricing</h3>
            
            <div className="form-field-group">
              <label>Price (Rp)</label>
              <input 
                type="number" 
                name="harga" 
                value={formData.harga} 
                onChange={handleChange} 
                placeholder="300000" 
                min="0"
                required 
              />
            </div>
            
            <div className="form-field-group" style={{ marginTop: '1rem' }}>
              <label>Compare at Price (Optional)</label>
              <input 
                type="number" 
                placeholder="e.g. 350000 (For discounts)" 
              />
            </div>
          </div>

          <div className="form-actions-bottom">
            <button type="button" className="btn-discard" onClick={() => navigate('/admin/products')}>
              Discard
            </button>
            <button type="submit" className="admin-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : (isEditing ? 'Save Changes' : 'Add Product')}
            </button>
          </div>

        </div>

      </form>
    </div>
  );
};

export default AdminProductForm;
