import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { productAPI, cartAPI, API_ENDPOINTS } from "../api/axiosConfig";
import "../styles/ProductDetail.css";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);

  const isLoggedIn = !!localStorage.getItem("token");

  useEffect(() => {
    fetchProductDetail();
    setQuantity(1); // Reset kuantitas ke 1 tiap kali ganti produk
  }, [id]);

  const fetchProductDetail = async () => {
    try {
      setLoading(true);
      const res = await productAPI.get(`/products/${id}`);
      setProduct(res.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Gagal memuat produk");
    } finally {
      setLoading(false);
    }
  };

  const normalizeNotes = (notes) => {
    if (!notes || notes.length === 0) return [];
    const total = notes.reduce((sum, item) => sum + item.percent, 0);
    return notes
      .map((item) => ({
        ...item,
        percent: Math.round((item.percent / total) * 100),
      }))
      .sort((a, b) => b.percent - a.percent);
  };

  const getNoteColor = (noteName) => {
    const name = noteName.toLowerCase();
    if (name.includes("wood")) return "#8B5A2B"; 
    if (name.includes("amber")) return "#FFBF00"; 
    if (name.includes("rose") || name.includes("floral") || name.includes("jasmine")) return "#D4A5A5"; 
    if (name.includes("oud") || name.includes("musk")) return "#4A4A4A"; 
    if (name.includes("citrus") || name.includes("lemon") || name.includes("bergamot")) return "#E4A853"; 
    if (name.includes("fresh") || name.includes("aqua")) return "#A2C2E1"; 
    if (name.includes("vanilla") || name.includes("sweet")) return "#E6C594"; 
    return "#122028"; 
  };

  const handleQuantityChange = (e) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    if (val === "") {
      setQuantity("");
      return;
    }
    const num = parseInt(val, 10);
    const maxStock = product.stok || 0;
    
    if (num < 1) setQuantity(1);
    else if (num > maxStock) setQuantity(maxStock);
    else setQuantity(num);
  };

  const handleBlur = () => {
    if (quantity === "") setQuantity(1);
  };

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    if (!product.stok || product.stok <= 0) return;

    try {
      setAddingToCart(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      await cartAPI.post("/cart", 
        {
          product_id: Number(product.id), 
          quantity: Number(quantity)
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      // 1. Tampilkan pesan sukses di screen
      setSuccess("Berhasil menambahkan parfum ke keranjang!");
      
      // 2. LANGSUNG REDIRECT KE HALAMAN CART SETELAH 1 DETIK
      setTimeout(() => {
        navigate("/cart");
      }, 1000);

    } catch (err) {
      console.error("Detail Error Backend:", err.response ? err.response.data : err.message);
      
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "";
      const isAuthError = 
        err.response?.status === 401 || 
        err.response?.status === 403 || 
        errorMessage.toLowerCase().includes("tidak valid") || 
        errorMessage.toLowerCase().includes("kadaluarsa") ||
        errorMessage.toLowerCase().includes("unauthorized");

      if (isAuthError) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      if (errorMessage) {
        setError(errorMessage);
      } else {
        setError("Gagal menambahkan produk ke keranjang.");
      }
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) return <div className="loading">Loading product...</div>;
  if (!product) return <div className="error">Produk tidak ditemukan</div>;

  const isOutOfStock = !product.stok || product.stok <= 0;

  const notes = normalizeNotes(
    product.notes || [
      { name: "Woody", percent: 40 },
      { name: "Amber", percent: 30 },
      { name: "Rose", percent: 20 },
      { name: "Oud", percent: 10 },
    ]
  );

  return (
    <div className="product-detail-container">
      <Link to="/" className="back-link">
        ← BACK TO CATALOG
      </Link>

      <div className="product-card">
        <div className="product-image-section">
          <img
            src={
              product.gambar
                ? `${API_ENDPOINTS.PRODUCT}/uploads/${product.gambar}`
                : "/images/fallback.jpg"
            }
            alt={product.nama_parfum}
            className="product-detail-image"
            onError={(e) => {
              e.target.src = "/images/fallback.jpg";
            }}
          />
        </div>

        <div className="product-info-section">
          <p className="small-title">ROOM X HMNS</p>
          <h1 className="product-title">{product.nama_parfum}</h1>
          <p className="product-deskripsi">{product.deskripsi}</p>

          <div className="product-meta">
            <p>Brand : <strong>{product.brand}</strong></p>
            <p>Category : <strong>{product.kategori}</strong></p>
            <p>
              Stock :{" "}
              <strong className={isOutOfStock ? "stock-out" : "stock-in"}>
                {isOutOfStock ? "Out of Stock" : `${product.stok} pcs`}
              </strong>
            </p>
          </div>

          <div className="fragrance-notes">
            <h4>MAIN ACCORDS</h4>
            {notes.map((note, index) => (
              <div key={index} className="accord-item">
                <div className="accord-header">
                  <span>{note.name}</span>
                  <span>{note.percent}%</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${note.percent}%`,
                      backgroundColor: getNoteColor(note.name),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* PERUBAHAN UTAMA: Harga dikali dengan quantity secara real-time */}
          <div className="product-price">
            Rp {((product.harga || 0) * (quantity || 1)).toLocaleString("id-ID")}
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          {!isOutOfStock && (
            <div className="quantity-controls">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                −
              </button>
              <input
                type="text"
                value={quantity}
                onChange={handleQuantityChange}
                onBlur={handleBlur}
              />
              <button 
                onClick={() => setQuantity(Math.min(product.stok, quantity + 1))}
                disabled={quantity >= product.stok}
              >
                +
              </button>
            </div>
          )}

          <button
            className="product-detail-add-to-cart-btn"
            onClick={handleAddToCart}
            disabled={addingToCart || isOutOfStock}
          >
            {addingToCart 
              ? "ADDING..." 
              : isOutOfStock 
              ? "OUT OF STOCK" 
              : "ADD TO CART"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;