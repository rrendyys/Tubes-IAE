const db = require('../config/database');

// Model untuk tabel perfumes & reviews
const ProductModel = {
    // Pencarian & Filtering
    search: (filters, callback) => {
        let query = 'SELECT * FROM perfumes WHERE 1=1';
        let params = [];

        if (filters.q) { query += ' AND nama_parfum LIKE ?'; params.push(`%${filters.q}%`); }
        if (filters.brand) { query += ' AND brand LIKE ?'; params.push(`%${filters.brand}%`); }
        if (filters.kategori) { query += ' AND kategori = ?'; params.push(filters.kategori); }
        if (filters.minPrice) { query += ' AND harga >= ?'; params.push(Number(filters.minPrice)); }
        if (filters.maxPrice) { query += ' AND harga <= ?'; params.push(Number(filters.maxPrice)); }

        db.query(query, params, callback);
    },

    // SELECT DISTINCT kategori
    getCategories: (callback) => {
        db.query('SELECT DISTINCT kategori FROM perfumes', callback);
    },

    // SELECT produk terdekat (Haversine formula)
    getNearby: (lat, lon, callback) => {
        const query = `
            SELECT *, 
            (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance 
            FROM perfumes 
            HAVING distance < 100 
            ORDER BY distance ASC`;
        db.query(query, [lat, lon, lat], callback);
    },

    // SELECT produk by id
    getById: (id, callback) => {
        db.query('SELECT * FROM perfumes WHERE id = ?', [id], callback);
    },

    // SELECT semua produk
    getAll: (callback) => {
        db.query('SELECT * FROM perfumes', callback);
    },

    // INSERT produk baru
    create: (data, callback) => {
        const query = 'INSERT INTO perfumes (nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
        db.query(query, [data.nama_parfum, data.brand, data.harga, data.stok, data.deskripsi, data.kategori, data.ukuran_ml, data.gambar, data.latitude, data.longitude], callback);
    },

    // UPDATE produk
    update: (id, data, callback) => {
        if (data.gambar) {
            const query = 'UPDATE perfumes SET nama_parfum=?, brand=?, harga=?, stok=?, deskripsi=?, kategori=?, gambar=? WHERE id=?';
            db.query(query, [data.nama_parfum, data.brand, data.harga, data.stok, data.deskripsi, data.kategori, data.gambar, id], callback);
        } else {
            const query = 'UPDATE perfumes SET nama_parfum=?, brand=?, harga=?, stok=?, deskripsi=?, kategori=? WHERE id=?';
            db.query(query, [data.nama_parfum, data.brand, data.harga, data.stok, data.deskripsi, data.kategori, id], callback);
        }
    },

    // DELETE produk
    delete: (id, callback) => {
        db.query('DELETE FROM perfumes WHERE id = ?', [id], callback);
    },

    // INSERT review baru
    createReview: (data, callback) => {
        const query = 'INSERT INTO reviews (product_id, user_id, rating, komentar, created_at) VALUES (?, ?, ?, ?, NOW())';
        db.query(query, [data.product_id, data.user_id, data.rating, data.komentar], callback);
    },

    // SELECT reviews by product id (JOIN users)
    getReviewsByProduct: (productId, callback) => {
        const query = `
            SELECT r.id, r.rating, r.komentar, r.created_at, u.nama as nama_user 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.product_id = ? 
            ORDER BY r.created_at DESC`;
        db.query(query, [productId], callback);
    }
};

module.exports = ProductModel;
