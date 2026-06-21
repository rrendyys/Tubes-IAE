const ProductService = require('../services/productService');

// Controller untuk formatting response JSON product endpoints
const ProductController = {
    // GET /products/search
    search: (req, res) => {
        const { brand, kategori, minPrice, maxPrice, q } = req.query;
        ProductService.search({ brand, kategori, minPrice, maxPrice, q }, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: `Berhasil menemukan ${results.length} produk`, data: results });
        });
    },

    // GET /products/categories
    getCategories: (req, res) => {
        ProductService.getCategories((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            const categories = results.map(r => r.kategori).filter(c => c !== null);
            res.json({ message: "Daftar kategori parfum", data: categories });
        });
    },

    // GET /products/nearby
    getNearby: (req, res) => {
        const lat = parseFloat(req.query.lat);
        const lon = parseFloat(req.query.lon);

        if (isNaN(lat) || isNaN(lon)) {
            return res.status(400).json({ message: "Latitude dan Longitude harus berupa angka!" });
        }

        ProductService.getNearby(lat, lon, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan di radius 100km!" });
            res.json({ message: "Menampilkan parfum terdekat", data: results });
        });
    },

    // GET /products/:id
    getById: (req, res) => {
        ProductService.getById(req.params.id, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan!" });
            res.json(result[0]);
        });
    },

    // GET /products
    getAll: (req, res) => {
        ProductService.getAll((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // POST /products (Admin)
    create: (req, res) => {
        const { nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, latitude, longitude } = req.body;
        const gambar = req.file ? req.file.filename : null;

        ProductService.create({ nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude }, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "Parfum berhasil ditambahkan!" });
        });
    },

    // PATCH /products/:id (Admin)
    update: (req, res) => {
        const { nama_parfum, brand, harga, stok, deskripsi, kategori } = req.body;
        const gambar = req.file ? req.file.filename : null;

        ProductService.update(req.params.id, { nama_parfum, brand, harga, stok, deskripsi, kategori, gambar }, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Data parfum berhasil diupdate!" });
        });
    },

    // DELETE /products/:id (Admin)
    delete: (req, res) => {
        ProductService.delete(req.params.id, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Parfum berhasil dihapus!" });
        });
    },

    // POST /products/:id/reviews (User)
    createReview: (req, res) => {
        const { rating, komentar } = req.body;
        const product_id = req.params.id;
        const user_id = req.user.id;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Rating harus antara 1-5" });
        }

        ProductService.createReview({ product_id, user_id, rating, komentar }, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "Review berhasil dikirim, makasih ya!" });
        });
    },

    // GET /products/:id/reviews
    getReviews: (req, res) => {
        ProductService.getReviewsByProduct(req.params.id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ data: results });
        });
    }
};

module.exports = ProductController;
