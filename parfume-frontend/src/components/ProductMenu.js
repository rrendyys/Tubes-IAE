import React, { useEffect, useState } from 'react';
import { getAllProducts } from '../api/productService';
import { Link } from 'react-router-dom';

const ProductMenu = () => {
  const [products, setProducts] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getAllProducts();
        setProducts(data || []);
      } catch (err) {
        console.error('Error fetching products for menu', err);
      }
    };
    fetchProducts();
  }, []);

  const toggleMenu = () => setOpen(!open);

  return (
    <div className="product-menu" onMouseLeave={() => setOpen(false)}>
      <button className="menu-trigger" onClick={toggleMenu}>Produk</button>
      {open && (
        <ul className="menu-list">
          {products.map(p => (
            <li key={p.id}>
              <Link to={`/product/${p.id}`} onClick={() => setOpen(false)}>{p.nama_parfum}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ProductMenu;
