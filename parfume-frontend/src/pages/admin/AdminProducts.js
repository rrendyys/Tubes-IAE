import React, { useState, useEffect } from 'react';
import { getAllProducts, deleteProduct, createProduct, updateProduct } from '../../api/productService';
import { API_ENDPOINTS } from '../../api/axiosConfig';
import '../../styles/Admin.css';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    nama_parfum: '',
    brand: '',
    harga: '',
    stok: '',
    deskripsi: '',
    kategori: '',
    ukuran_ml: '',
    gambar: null
  });
  const [categories, setCategories] = useState(['Floral', 'Fruity', 'Woody', 'Unisex', 'Oriental']);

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

  const handleOpenModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      nama_parfum: '',
      brand: '',
      harga: '',
      stok: '',
      deskripsi: '',
      kategori: '',
      ukuran_ml: '',
      gambar: null
    });
    setShowModal(true);
  };

  const handleEditProduct = (product) => {
    setIsEditing(true);
    setEditingId(product.id);
    setFormData({
      nama_parfum: product.nama_parfum,
      brand: product.brand,
      harga: product.harga,
      stok: product.stok,
      deskripsi: product.deskripsi,
      kategori: product.kategori,
      ukuran_ml: product.ukuran_ml || '',
      gambar: null
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      nama_parfum: '',
      brand: '',
      harga: '',
      stok: '',
      deskripsi: '',
      kategori: '',
      ukuran_ml: '',
      gambar: null
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData(prev => ({ ...prev, [name]: files[0] }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (isEditing) {
        // For updates, we only send fields that can be updated without file upload
        const updateData = {
          nama_parfum: formData.nama_parfum,
          brand: formData.brand,
          harga: parseFloat(formData.harga),
          stok: parseInt(formData.stok),
          deskripsi: formData.deskripsi
        };
        await updateProduct(editingId, updateData);
        alert('Product updated successfully!');
      } else {
        // For creation, we need FormData for file upload
        const submitData = new FormData();
        submitData.append('nama_parfum', formData.nama_parfum);
        submitData.append('brand', formData.brand);
        submitData.append('harga', formData.harga);
        submitData.append('stok', formData.stok);
        submitData.append('deskripsi', formData.deskripsi);
        submitData.append('kategori', formData.kategori);
        submitData.append('ukuran_ml', formData.ukuran_ml || '');
        if (formData.gambar) {
          submitData.append('gambar', formData.gambar);
        }
        await createProduct(submitData);
        alert('Product created successfully!');
      }
      
      fetchProducts();
      handleCloseModal();
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
      console.error(err);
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

  return (
    <div className="admin-module">
      <div className="admin-module-header">
        <h2>Products Management</h2>
        <button className="admin-btn-primary" onClick={handleOpenModal}>+ Add New Product</button>
      </div>

      <div className="dashboard-stats">
  <div className="stat-card">
    <h4>Total Products</h4>
    <h2>{products.length}</h2>
  </div>

  <div className="stat-card">
    <h4>Total Categories</h4>
    <h2>5</h2>
  </div>

  <div className="stat-card">
    <h4>Total Stock</h4>
    <h2>
      {products.reduce((sum, item) => sum + (item.stock || 0), 0)}
    </h2>
  </div>

  <div className="stat-card">
    <h4>Status</h4>
    <h2>Active</h2>
  </div>
</div>
      
      {loading ? <p>Loading products...</p> : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Image</th>
              <th>Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>
                  <img src={`${API_ENDPOINTS.PRODUCT}/uploads/${p.gambar}`} alt={p.nama_parfum} width="50" style={{borderRadius: '4px'}} />
                </td>
                <td>{p.nama_parfum}</td>
                <td>{p.brand}</td>
                <td>{p.kategori}</td>
                <td>Rp {p.harga.toLocaleString()}</td>
                <td>{p.stok}</td>
                <td>
                  <button className="admin-btn-edit" onClick={() => handleEditProduct(p)}>Edit</button>
                  <button className="admin-btn-delete" onClick={() => handleDelete(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Modal Form */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{isEditing ? 'Edit Product' : 'Add New Product'}</h3>
              <button className="modal-close-btn" onClick={handleCloseModal}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="product-form">
              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  name="nama_parfum"
                  value={formData.nama_parfum}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Brand</label>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Price (Rp)</label>
                  <input
                    type="number"
                    name="harga"
                    value={formData.harga}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    name="stok"
                    value={formData.stok}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select
                    name="kategori"
                    value={formData.kategori}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Size (ml)</label>
                  <input
                    type="number"
                    name="ukuran_ml"
                    value={formData.ukuran_ml}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="deskripsi"
                  value={formData.deskripsi}
                  onChange={handleInputChange}
                  rows="4"
                />
              </div>

              {!isEditing && (
                <div className="form-group">
                  <label>Image</label>
                  <input
                    type="file"
                    name="gambar"
                    onChange={handleInputChange}
                    accept="image/*"
                  />
                </div>
              )}

              <div className="form-actions">
                <button type="button" className="admin-btn-outline" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="admin-btn-primary">
                  {isEditing ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
