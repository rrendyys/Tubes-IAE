import React, { useState, useEffect } from 'react';
import { getAllProducts, deleteProduct, createProduct, updateProduct } from '../../api/productService';

const AdminProducts = () => {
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

  return (
    <div className="admin-module">
      <div className="admin-module-header">
        <h2>Products Management</h2>
        <button className="admin-btn-primary">+ Add New Product</button>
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
                  <img src={`http://localhost:5002/uploads/${p.gambar}`} alt={p.nama_parfum} width="50" style={{borderRadius: '4px'}} />
                </td>
                <td>{p.nama_parfum}</td>
                <td>{p.brand}</td>
                <td>{p.kategori}</td>
                <td>Rp {p.harga.toLocaleString()}</td>
                <td>{p.stok}</td>
                <td>
                  <button className="admin-btn-edit">Edit</button>
                  <button className="admin-btn-delete" onClick={() => handleDelete(p.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminProducts;
