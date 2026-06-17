const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const cors = require('cors');
app.use(cors());

// Middleware Verifikasi Token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Akses ditolak, token hilang!" });

    jwt.verify(token, process.env.JWT_SECRET || 'rahasia_parfum', (err, user) => {
        if (err) return res.status(403).json({ message: "Token tidak valid atau kadaluarsa!" });
        req.user = user;
        next();
    });
};

// Konfigurasi Multer untuk Upload Gambar
const storage = multer.diskStorage({
    destination: (req, file, cb) => { cb(null, 'uploads/'); },
    filename: (req, file, cb) => { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'iae'
});

db.connect(err => {
    if (err) {
        console.error('❌ Product Service gagal konek ke DB:', err.message);
        return;
    }

    console.log(
        '✅ Product Service terhubung ke Database: ' +
        (process.env.DB_NAME || 'iae')
    );
});

db.connect(err => {
    if (err) return console.error('Product Service gagal konek ke DB:', err.message);
    console.log('✅ Product Service terhubung ke Database:', db.config.database);
});

// 1. ENDPOINT PENCARIAN & FILTERING
app.get('/products/search', (req, res) => {
    const { brand, kategori, minPrice, maxPrice, q } = req.query;
    let query = 'SELECT * FROM perfumes WHERE 1=1';
    let params = [];

    if (q) { query += ' AND nama_parfum LIKE ?'; params.push(`%${q}%`); }
    if (brand) { query += ' AND brand LIKE ?'; params.push(`%${brand}%`); }
    if (kategori) { query += ' AND kategori = ?'; params.push(kategori); }
    if (minPrice) { query += ' AND harga >= ?'; params.push(Number(minPrice)); }
    if (maxPrice) { query += ' AND harga <= ?'; params.push(Number(maxPrice)); }

    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: `Berhasil menemukan ${results.length} produk`, data: results });
    });
});

// 2. ENDPOINT GET CATEGORIES
app.get('/products/categories', (req, res) => {
    db.query('SELECT DISTINCT kategori FROM perfumes', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        const categories = results.map(r => r.kategori).filter(c => c !== null);
        res.json({ message: "Daftar kategori parfum", data: categories });
    });
});

// 3. ENDPOINT GET PRODUCTS NEARBY
app.get('/products/nearby', (req, res) => {
    const lat = parseFloat(req.query.lat);
    const lon = parseFloat(req.query.lon);

    if (isNaN(lat) || isNaN(lon)) {
        return res.status(400).json({ message: "Latitude dan Longitude harus berupa angka!" });
    }

    const query = `
        SELECT *, 
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance 
        FROM perfumes 
        HAVING distance < 100 
        ORDER BY distance ASC`;

    db.query(query, [lat, lon, lat], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan di radius 100km!" });
        res.json({ message: "Menampilkan parfum terdekat", data: results });
    });
});

// 4. ENDPOINT GET PRODUCT BY ID
app.get('/products/:id', (req, res) => {
    db.query('SELECT * FROM perfumes WHERE id = ?', [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan!" });
        res.json(result[0]);
    });
});

// 5. ENDPOINT GET ALL PRODUCTS
app.get('/products', (req, res) => {

    console.log('==============================');
    console.log('GET /products DIPANGGIL');
    console.log('==============================');

    db.query('SELECT * FROM perfumes', (err, results) => {

        console.log('QUERY SELESAI');

        if (err) {
            console.log('❌ ERROR QUERY:', err);
            return res.status(500).json({
                error: err.message
            });
        }

        console.log('✅ JUMLAH DATA:', results.length);

        res.json(results);
    });

});

// 6. ENDPOINT TAMBAH PARFUM (Admin)
app.post('/products', authenticateToken, upload.single('gambar'), (req, res) => {
    const { nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, latitude, longitude } = req.body;
    const gambar = req.file ? req.file.filename : null;
    const query = 'INSERT INTO perfumes (nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    db.query(query, [nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: "Parfum berhasil ditambahkan!" });
    });
});

// 7. ENDPOINT UPDATE PARFUM (Admin)
app.patch('/products/:id', authenticateToken, (req, res) => {
    const { nama_parfum, brand, harga, stok, deskripsi } = req.body;
    const query = 'UPDATE perfumes SET nama_parfum=?, brand=?, harga=?, stok=?, deskripsi=? WHERE id=?';
    db.query(query, [nama_parfum, brand, harga, stok, deskripsi, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Data parfum berhasil diupdate!" });
    });
});

// 8. ENDPOINT HAPUS PARFUM (Admin)
app.delete('/products/:id', authenticateToken, (req, res) => {
    db.query('DELETE FROM perfumes WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Parfum berhasil dihapus!" });
    });
});

// 9. ENDPOINT TAMBAH REVIEW (User)
app.post('/products/:id/reviews', authenticateToken, (req, res) => {
    const { rating, komentar } = req.body;
    const product_id = req.params.id;
    const user_id = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "Rating harus antara 1-5" });
    }

    const query = 'INSERT INTO reviews (product_id, user_id, rating, komentar, created_at) VALUES (?, ?, ?, ?, NOW())';
    db.query(query, [product_id, user_id, rating, komentar], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: "Review berhasil dikirim, makasih ya!" });
    });
});

// 10. ENDPOINT GET REVIEWS BY PRODUCT ID
app.get('/products/:id/reviews', (req, res) => {
    const query = `
        SELECT r.id, r.rating, r.komentar, r.created_at, u.nama as nama_user 
        FROM reviews r 
        JOIN users u ON r.user_id = u.id 
        WHERE r.product_id = ? 
        ORDER BY r.created_at DESC`;
    
    db.query(query, [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: results });
    });
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Product service running on port ${PORT}`));