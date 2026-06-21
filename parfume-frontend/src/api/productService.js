import { productAPI } from "./axiosConfig";

// GET ALL PRODUCTS
export const getAllProducts = async () => {
  try {
    const response = await productAPI.get("/products");
    console.log("✅ Products Response:", response.data);
    return Array.isArray(response.data) ? response.data : response.data.produk || [];
  } catch (error) {
    console.error("❌ Error get products:", error.message);
    throw error;
  }
};

// SEARCH PRODUCTS
export const searchProducts = async (params) => {
  try {
    const response = await productAPI.get("/products/search", { params });
    console.log("✅ Search Response:", response.data);
    return Array.isArray(response.data) ? response.data : response.data.data || [];
  } catch (error) {
    console.error("❌ Error search products:", error.message);
    throw error;
  }
};

// GET PRODUCT BY ID
export const getProductById = async (id) => {
  try {
    const response = await productAPI.get(`/products/${id}`);
    console.log("✅ Product Detail Response:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ Error get product detail:", error.message);
    throw error;
  }
};

// --- ADMIN CRUD OPERATIONS ---

export const createProduct = async (formData) => {
  try {
    // Note: Since we have file upload, headers might need multipart/form-data
    // but axiosConfig already sets Content-Type to application/json.
    // We override it here if it's FormData.
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    };
    const response = await productAPI.post("/products", formData, config);
    return response.data;
  } catch (error) {
    console.error("❌ Error create product:", error.message);
    throw error;
  }
};

export const updateProduct = async (id, data) => {
  try {
    const response = await productAPI.patch(`/products/${id}`, data);
    return response.data;
  } catch (error) {
    console.error("❌ Error update product:", error.message);
    throw error;
  }
};

export const deleteProduct = async (id) => {
  try {
    const response = await productAPI.delete(`/products/${id}`);
    return response.data;
  } catch (error) {
    console.error("❌ Error delete product:", error.message);
    throw error;
  }
};