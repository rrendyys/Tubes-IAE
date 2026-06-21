const ProductModel = require('../models/productModel');

// Service untuk business logic Product
const ProductService = {
    // Pencarian & Filtering
    search: (filters, callback) => {
        ProductModel.search(filters, callback);
    },

    // Get semua kategori
    getCategories: (callback) => {
        ProductModel.getCategories(callback);
    },

    // Get produk terdekat
    getNearby: (lat, lon, callback) => {
        ProductModel.getNearby(lat, lon, callback);
    },

    // Get produk by id
    getById: (id, callback) => {
        ProductModel.getById(id, callback);
    },

    // Get semua produk
    getAll: (callback) => {
        ProductModel.getAll(callback);
    },

    // Tambah produk baru
    create: (data, callback) => {
        ProductModel.create(data, callback);
    },

    // Update produk
    update: (id, data, callback) => {
        ProductModel.update(id, data, callback);
    },

    // Hapus produk
    delete: (id, callback) => {
        ProductModel.delete(id, callback);
    },

    // Tambah review
    createReview: (data, callback) => {
        ProductModel.createReview(data, callback);
    },

    // Get reviews by product id
    getReviewsByProduct: (productId, callback) => {
        ProductModel.getReviewsByProduct(productId, callback);
    }
};

module.exports = ProductService;
