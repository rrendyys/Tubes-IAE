const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const midtransClient = require('midtrans-client');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.IO Setup dengan CORS
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Middleware
app.use(express.json());
app.use(cors());

// Serve static perfume images from the uploads directory in root
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Konfigurasi Multer untuk Upload Gambar (disimpan di uploads di root)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, 'uploads'));
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Konfigurasi Midtrans
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || 'Mid-server-QA2fUumeGUn7usXu_-Ge1mEM';
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || 'Mid-client-yI0cfmgA7BUCf4Rm';
let snap = new midtransClient.Snap({
    isProduction: false,
    serverKey: MIDTRANS_SERVER_KEY,
    clientKey: MIDTRANS_CLIENT_KEY
});

// Koneksi ke Database MySQL
const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'IAE'
});

db.connect(err => {
    if (err) {
        console.error('Database connection failed:', err.message);
        return;
    }
    console.log('Database connected: ' + (process.env.DB_NAME || 'IAE'));
});

// Middleware untuk Verifikasi Token JWT
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: "Token hilang! Silakan login kembali." });

    jwt.verify(token, process.env.JWT_SECRET || 'rahasia_parfum', (err, user) => {
        if (err) return res.status(403).json({ message: "Token tidak valid atau kadaluarsa!" });
        req.user = user;
        next();
    });
};

// Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'Unified server is running', timestamp: new Date().toISOString() });
});

// ==========================================
// 1. AUTH SERVICE ENDPOINTS
// ==========================================

// Endpoint Registrasi
app.post('/auth/register', async (req, res) => {
    try {
        const { nama, email, password, role, no_hp, alamat } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = 'INSERT INTO users (nama, email, password, role, no_hp, alamat) VALUES (?, ?, ?, ?, ?, ?)';
        db.query(query, [nama, email, hashedPassword, role || 'user', no_hp, alamat], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "User berhasil didaftarkan!" });
        });
    } catch (error) {
        res.status(500).json({ error: "Terjadi kesalahan server saat registrasi" });
    }
});

// Endpoint Login
app.post('/auth/login', (req, res) => {
    const { email, password } = req.body;

    const query = 'SELECT * FROM users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "User tidak ditemukan" });

        const user = results[0];

        try {
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) return res.status(401).json({ message: "Password salah" });

            const token = jwt.sign(
                { id: user.id, nama: user.nama, role: user.role },
                process.env.JWT_SECRET || 'rahasia_parfum',
                { expiresIn: '1h' }
            );

            res.json({
                message: "Login Berhasil",
                token,
                user: { id: user.id, nama: user.nama, role: user.role }
            });
        } catch (error) {
            res.status(500).json({ message: "Terjadi kesalahan pada server" });
        }
    });
});

// Get All Users (Admin Only)
app.get('/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: "Akses khusus admin!" });

    db.query('SELECT id, nama, email, role, created_at FROM users', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Update User Status (Admin Only)
app.patch('/users/:id/status', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Cuma Admin yang bisa ganti status user!" });
    }

    const { status } = req.body; // 'active' atau 'blocked'
    const query = 'UPDATE users SET status = ? WHERE id = ?';

    db.query(query, [status, req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "User gak ketemu" });
        res.json({ message: `Status user ID ${req.params.id} sekarang jadi ${status}` });
    });
});

// Get User Statistics (Admin Only)
app.get('/admin/user-stats', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Akses khusus Admin!" });
    }

    const query = `
        SELECT 
            COUNT(*) as total_users,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_users,
            SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended_users
        FROM users`;

    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: results[0] });
    });
});

// Get User Profile
app.get('/auth/profile', authenticateToken, (req, res) => {
    db.query('SELECT id, nama, email, role, no_hp, alamat FROM users WHERE id = ?', [req.user.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

// Update User Profile
app.patch('/auth/update-profile', authenticateToken, (req, res) => {
    const { nama, no_hp, alamat } = req.body;
    db.query('UPDATE users SET nama = ?, no_hp = ?, alamat = ? WHERE id = ?',
        [nama, no_hp, alamat, req.user.id], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Profil berhasil diperbarui!" });
        });
});

// Update Password
app.patch('/auth/update-password', authenticateToken, async (req, res) => {
    const { newPassword } = req.body;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Password berhasil diganti!" });
    });
});

// Forgot Password
app.post('/auth/forgot-password', (req, res) => {
    const { email } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Email tidak terdaftar!" });

        const user = results[0];
        const resetCode = crypto.randomInt(100000, 999999).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        db.query('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [user.id], () => {
            db.query(
                'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
                [user.id, resetCode, expiresAt],
                (err) => {
                    if (err) return res.status(500).json({ error: err.message });

                    res.json({
                        message: `Kode reset password telah dikirim ke ${email}.`,
                        resetCode: resetCode,
                        expiresIn: '15 menit'
                    });
                }
            );
        });
    });
});

// Verify Reset Code
app.post('/auth/verify-reset-code', (req, res) => {
    const { email, code } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Email tidak terdaftar!" });

        const user = results[0];

        db.query(
            'SELECT * FROM password_resets WHERE user_id = ? AND token = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
            [user.id, code],
            (err, resetResults) => {
                if (err) return res.status(500).json({ error: err.message });
                if (resetResults.length === 0) {
                    return res.status(400).json({ message: "Kode tidak valid atau sudah kadaluarsa!" });
                }

                const resetToken = jwt.sign(
                    { id: user.id, resetId: resetResults[0].id, purpose: 'password-reset' },
                    process.env.JWT_SECRET || 'rahasia_parfum',
                    { expiresIn: '15m' }
                );

                res.json({
                    message: "Kode valid! Silakan masukkan password baru.",
                    resetToken
                });
            }
        );
    });
});

// Reset Password
app.post('/auth/reset-password', async (req, res) => {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
        return res.status(400).json({ message: "Token dan password baru harus diisi!" });
    }

    try {
        const decoded = jwt.verify(resetToken, process.env.JWT_SECRET || 'rahasia_parfum');

        if (decoded.purpose !== 'password-reset') {
            return res.status(400).json({ message: "Token tidak valid untuk reset password!" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, decoded.id], (err) => {
            if (err) return res.status(500).json({ error: err.message });

            db.query('UPDATE password_resets SET used = 1 WHERE id = ?', [decoded.resetId]);

            res.json({ message: "Password berhasil direset! Silakan login dengan password baru." });
        });
    } catch (error) {
        return res.status(400).json({ message: "Token reset tidak valid atau sudah kadaluarsa!" });
    }
});


// ==========================================
// 2. PRODUCT SERVICE ENDPOINTS
// ==========================================

// Pencarian & Filtering Parfum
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

// Get Categories
app.get('/products/categories', (req, res) => {
    db.query('SELECT DISTINCT kategori FROM perfumes', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        const categories = results.map(r => r.kategori).filter(c => c !== null);
        res.json({ message: "Daftar kategori parfum", data: categories });
    });
});

// Get Products Nearby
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

// Get Product By ID
app.get('/products/:id', (req, res) => {
    db.query('SELECT * FROM perfumes WHERE id = ?', [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan!" });
        res.json(result[0]);
    });
});

// Get All Products
app.get('/products', (req, res) => {
    db.query('SELECT * FROM perfumes', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Tambah Parfum (Admin)
app.post('/products', authenticateToken, upload.single('gambar'), (req, res) => {
    const { nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, latitude, longitude } = req.body;
    const gambar = req.file ? req.file.filename : null;
    const query = 'INSERT INTO perfumes (nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    db.query(query, [nama_parfum, brand, harga, stok, deskripsi, kategori, ukuran_ml, gambar, latitude, longitude], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: "Parfum berhasil ditambahkan!" });
    });
});

// Update Parfum (Admin)
app.patch('/products/:id', authenticateToken, upload.single('gambar'), (req, res) => {
    const { nama_parfum, brand, harga, stok, deskripsi, kategori } = req.body;
    let query = 'UPDATE perfumes SET nama_parfum=?, brand=?, harga=?, stok=?, deskripsi=?, kategori=? WHERE id=?';
    let params = [nama_parfum, brand, harga, stok, deskripsi, kategori, req.params.id];

    if (req.file) {
        query = 'UPDATE perfumes SET nama_parfum=?, brand=?, harga=?, stok=?, deskripsi=?, kategori=?, gambar=? WHERE id=?';
        params = [nama_parfum, brand, harga, stok, deskripsi, kategori, req.file.filename, req.params.id];
    }

    db.query(query, params, (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Data parfum berhasil diupdate!" });
    });
});

// Hapus Parfum (Admin)
app.delete('/products/:id', authenticateToken, (req, res) => {
    db.query('DELETE FROM perfumes WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Parfum berhasil dihapus!" });
    });
});

// Tambah Review (User)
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

// Get Reviews By Product ID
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


// ==========================================
// 3. CART & ORDER SERVICE ENDPOINTS
// ==========================================

// Menambahkan Item ke Cart
app.post('/cart', authenticateToken, (req, res) => {
    const { product_id, quantity } = req.body;
    const user_id = req.user.id;

    if (!product_id) return res.status(400).json({ message: "Product ID harus diisi!" });

    const query = 'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)';
    db.query(query, [user_id, product_id, quantity || 1], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: "Berhasil menambahkan parfum ke keranjang!" });
    });
});

// Lihat Isi Cart
app.get('/cart', authenticateToken, (req, res) => {
    const user_id = req.user.id;
    const query = `
        SELECT cart.id, perfumes.nama_parfum, perfumes.brand, perfumes.harga, perfumes.gambar, cart.quantity 
        FROM cart 
        JOIN perfumes ON cart.product_id = perfumes.id 
        WHERE cart.user_id = ?`;

    db.query(query, [user_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ user_id: user_id, keranjang: results }); // Keeps support for both 'keranjang' and raw structure if frontend uses either
    });
});

// Update Quantity Cart
app.patch('/cart/:id', authenticateToken, (req, res) => {
    const { quantity } = req.body;
    const cartId = req.params.id;
    db.query('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
        [quantity, cartId, req.user.id], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
            res.json({ message: "Jumlah pesanan berhasil diupdate!" });
        });
});

// Hapus Item dari Cart
app.delete('/cart/:id', authenticateToken, (req, res) => {
    const cartId = req.params.id;
    db.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, req.user.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
        res.json({ message: "Item berhasil dihapus dari keranjang!" });
    });
});

// Checkout (Buat Pesanan)
app.post('/orders/checkout', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const userName = req.user.nama || 'Customer';
    const getCartQuery = `
        SELECT c.product_id, c.quantity, p.harga 
        FROM cart c JOIN perfumes p ON c.product_id = p.id 
        WHERE c.user_id = ?`;

    db.query(getCartQuery, [userId], (err, cartItems) => {
        if (err) return res.status(500).json({ error: err.message });
        if (cartItems.length === 0) return res.status(400).json({ message: "Keranjang kosong!" });

        let totalHarga = 0;
        cartItems.forEach(item => { totalHarga += (item.harga * item.quantity); });

        db.query('INSERT INTO orders (user_id, total_harga, status, created_at) VALUES (?, ?, "Pending", NOW())',
            [userId, totalHarga], (err, orderResult) => {
                if (err) return res.status(500).json({ error: err.message });

                const orderId = orderResult.insertId;
                const values = cartItems.map(item => [orderId, item.product_id, item.quantity]);

                db.query('INSERT INTO order_items (order_id, product_id, quantity) VALUES ?', [values], (err) => {
                    if (err) return res.status(500).json({ error: err.message });

                    db.query('DELETE FROM cart WHERE user_id = ?', [userId], () => {
                        // SOCKET.IO: Emit event pesanan baru ke admin
                        const orderData = {
                            id: orderId,
                            order_id: orderId,
                            user_id: userId,
                            customer_name: userName,
                            total_harga: totalHarga,
                            status: 'Pending',
                            created_at: new Date().toISOString()
                        };
                        io.to('admin_room').emit('new_order', orderData);
                        console.log(`[Socket.IO] Emitted new_order #${orderId} to admin_room`);

                        // Buat transaksi Midtrans
                        const midtransOrderId = `ORDER-${orderId}-${Date.now()}`;
                        let parameter = {
                            "transaction_details": {
                                "order_id": midtransOrderId,
                                "gross_amount": parseInt(totalHarga)
                            },
                            "customer_details": {
                                "first_name": userName,
                                "email": req.user.email || "customer@mail.com"
                            },
                            "usage_limit": 1
                        };

                        snap.createTransaction(parameter)
                            .then((transaction) => {
                                console.log(`[Midtrans] Token generated successfully for order #${orderId}`);
                                res.json({
                                    message: "Checkout berhasil!",
                                    order_id: orderId,
                                    total_bayar: totalHarga,
                                    midtrans_token: transaction.token,
                                    midtrans_client_key: MIDTRANS_CLIENT_KEY
                                });
                            })
                            .catch((midtransErr) => {
                                console.error(`[Midtrans] Error generating token for order #${orderId}:`, midtransErr.message);
                                res.json({
                                    message: "Checkout berhasil!",
                                    order_id: orderId,
                                    total_bayar: totalHarga,
                                    midtrans_error: midtransErr.message
                                });
                            });
                    });
                });
            });
    });
});

// Lihat Riwayat Pesanan
app.get('/orders/my-orders', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const query = 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC';

    db.query(query, [userId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) {
            return res.status(404).json({ message: "Detail pesanan tidak ditemukan!" });
        }
        res.json(results);
    });
});

// Lihat Detail Pesanan (Admin & User)
app.get('/orders/details/:id', authenticateToken, (req, res) => {
    const orderId = req.params.id;
    const query = `
        SELECT oi.*, p.nama_parfum, p.brand 
        FROM order_items oi
        LEFT JOIN perfumes p ON oi.product_id = p.id
        WHERE oi.order_id = ?`;

    db.query(query, [orderId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Update Order Status (Dari Frontend Frontend)
app.post('/orders/update-status', authenticateToken, (req, res) => {
    const { order_id, status } = req.body;
    const userId = req.user.id;
    
    // Verifikasi bahwa order ini milik user yang sedang login (keamanan)
    db.query('SELECT * FROM orders WHERE id = ? AND user_id = ?', [order_id, userId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Pesanan tidak ditemukan atau Anda tidak berhak!" });
        
        // Cek status sebelumnya
        const currentStatus = results[0].status;
        
        // Simpan status baru
        db.query('UPDATE orders SET status = ? WHERE id = ?', [status, order_id], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            
            // Jika baru saja menjadi Success, kurangi stok
            if ((status === 'Success' || status === 'success') && currentStatus !== 'Success' && currentStatus !== 'success') {
                db.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [order_id], (err, items) => {
                    if (!err && items && items.length > 0) {
                        items.forEach(item => {
                            db.query('UPDATE perfumes SET stok = GREATEST(stok - ?, 0) WHERE id = ?', [item.quantity, item.product_id]);
                        });
                    }
                });
            }

            // Emit via socket ke admin agar dashboard Admin (termasuk sales-logs) terupdate realtime
            io.to('admin_room').emit('order_status_changed', { order_id, status });
            
            res.json({ message: "Status pesanan berhasil diperbarui!" });
        });
    });
});

// Check Stock
app.get('/orders/check-stock/:product_id', (req, res) => {
    db.query('SELECT nama_parfum, stok FROM perfumes WHERE id = ?', [req.params.product_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan" });
        res.json(results[0]);
    });
});

// Lihat Pendapatan (Admin Only)
app.get('/admin/revenue', authenticateToken, (req, res) => {
    db.query('SELECT SUM(total_harga) AS total_pendapatan, COUNT(*) AS total_transaksi FROM orders WHERE status IN ("Success", "success")', (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(result[0]);
    });
});

// Get Sales Logs (Admin Only)
app.get('/admin/sales-logs', authenticateToken, (req, res) => {
    const query = `
        SELECT o.id, o.total_harga, o.status, o.created_at, u.nama as customer_name
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
        LIMIT 50`;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Get Best Seller Products (Admin Only)
app.get('/admin/best-seller', authenticateToken, (req, res) => {
    const query = `
        SELECT p.nama_parfum, p.brand, p.harga, SUM(oi.quantity) as total_sold
        FROM order_items oi
        JOIN perfumes p ON oi.product_id = p.id
        GROUP BY oi.product_id, p.nama_parfum, p.brand, p.harga
        ORDER BY total_sold DESC
        LIMIT 10`;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Get Monthly Sales (Admin Only)
app.get('/admin/monthly-sales', authenticateToken, (req, res) => {
    const query = `
        SELECT DATE_FORMAT(created_at, '%b') as month, SUM(total_harga) as sales 
        FROM orders 
        WHERE status IN ('Success', 'success')
        GROUP BY DATE_FORMAT(created_at, '%b'), MONTH(created_at)
        ORDER BY MONTH(created_at) ASC`;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Get Filtered Revenue Analytics (Admin Only)
app.get('/admin/revenue-analytics', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Akses khusus Admin!" });
    }

    const { period } = req.query; // 'weekly', 'monthly', or 'yearly'
    
    let dateCondition = '';
    let joinDateCondition = '';
    let barGroupBy = '';
    let barSelect = '';
    let barOrder = '';
    let barDataFormatter = null;

    if (period === 'weekly') {
        // Last 7 days
        dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)";
        joinDateCondition = "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)";
        barSelect = "DATE_FORMAT(created_at, '%Y-%m-%d') as date_label, SUM(total_harga) as sales";
        barGroupBy = "DATE_FORMAT(created_at, '%Y-%m-%d')";
        barOrder = "DATE_FORMAT(created_at, '%Y-%m-%d') ASC";
        
        barDataFormatter = (results) => {
            const days = [];
            const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
            
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                
                const dayName = dayNames[d.getDay()];
                const dateLabel = `${d.getDate()} ${monthNames[d.getMonth()]}`;
                days.push({
                    key: dateStr,
                    label: `${dayName}, ${dateLabel}`,
                    shortLabel: dayName,
                    sales: 0
                });
            }
            
            results.forEach(row => {
                let rowDateStr = '';
                if (row.date_label instanceof Date) {
                    rowDateStr = row.date_label.toISOString().split('T')[0];
                } else {
                    rowDateStr = String(row.date_label).split('T')[0];
                }
                
                const match = days.find(day => day.key === rowDateStr);
                if (match) {
                    match.sales = Number(row.sales) || 0;
                }
            });
            
            return days.map(d => ({ label: d.shortLabel, fullLabel: d.label, sales: d.sales }));
        };
    } else if (period === 'monthly') {
        // Last 30 days
        dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)";
        joinDateCondition = "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)";
        barSelect = "DATE_FORMAT(created_at, '%Y-%m-%d') as date_label, SUM(total_harga) as sales";
        barGroupBy = "DATE_FORMAT(created_at, '%Y-%m-%d')";
        barOrder = "DATE_FORMAT(created_at, '%Y-%m-%d') ASC";
        
        barDataFormatter = (results) => {
            const days = [];
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
            
            for (let i = 29; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                
                const dateLabel = `${d.getDate()} ${monthNames[d.getMonth()]}`;
                days.push({
                    key: dateStr,
                    label: dateLabel,
                    sales: 0
                });
            }
            
            results.forEach(row => {
                let rowDateStr = '';
                if (row.date_label instanceof Date) {
                    rowDateStr = row.date_label.toISOString().split('T')[0];
                } else {
                    rowDateStr = String(row.date_label).split('T')[0];
                }
                
                const match = days.find(day => day.key === rowDateStr);
                if (match) {
                    match.sales = Number(row.sales) || 0;
                }
            });
            
            return days.map(d => ({ label: d.label, sales: d.sales }));
        };
    } else {
        // yearly, group by month of current year
        dateCondition = "YEAR(created_at) = YEAR(CURDATE())";
        joinDateCondition = "YEAR(o.created_at) = YEAR(CURDATE())";
        barSelect = "MONTH(created_at) as month_num, SUM(total_harga) as sales";
        barGroupBy = "MONTH(created_at)";
        barOrder = "MONTH(created_at) ASC";
        
        barDataFormatter = (results) => {
            const months_id = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
            const data = months_id.map((name, idx) => ({
                label: name,
                sales: 0
            }));
            
            results.forEach(row => {
                const monthIdx = row.month_num - 1;
                if (monthIdx >= 0 && monthIdx < 12) {
                    data[monthIdx].sales = Number(row.sales) || 0;
                }
            });
            
            return data;
        };
    }

    // Query 1: Total Revenue for period
    const totalRevQuery = `
        SELECT SUM(total_harga) as total_revenue, COUNT(*) as total_orders
        FROM orders 
        WHERE status IN ('Success', 'success') AND ${dateCondition}
    `;

    db.query(totalRevQuery, (err, revResult) => {
        if (err) return res.status(500).json({ error: err.message });
        
        const total_revenue = Number(revResult[0].total_revenue) || 0;
        const total_orders = Number(revResult[0].total_orders) || 0;

        // Query 2: Bar Chart Data
        const barQuery = `
            SELECT ${barSelect}
            FROM orders
            WHERE status IN ('Success', 'success') AND ${dateCondition}
            GROUP BY ${barGroupBy}
            ORDER BY ${barOrder}
        `;

        db.query(barQuery, (err, barResults) => {
            if (err) return res.status(500).json({ error: err.message });
            
            const barChartData = barDataFormatter(barResults);

            // Query 3: Pie Chart Data (Top 5 Best Seller perfumes for period)
            const pieQuery = `
                SELECT p.nama_parfum as name, SUM(oi.quantity) as value
                FROM order_items oi
                JOIN perfumes p ON oi.product_id = p.id
                JOIN orders o ON oi.order_id = o.id
                WHERE o.status IN ('Success', 'success') AND ${joinDateCondition}
                GROUP BY oi.product_id, p.nama_parfum
                ORDER BY value DESC
                LIMIT 5
            `;

            db.query(pieQuery, (err, pieResults) => {
                if (err) return res.status(500).json({ error: err.message });
                
                const pieChartData = pieResults.map(row => ({
                    name: row.name,
                    value: Number(row.value) || 0
                })).filter(row => row.value > 0);

                res.json({
                    period,
                    totalRevenue: total_revenue,
                    totalOrders: total_orders,
                    barChartData,
                    pieChartData
                });
            });
        });
    });
});

// Update Status Pesanan (Admin)
app.patch('/orders/history/:id', authenticateToken, (req, res) => {
    const { status } = req.body;
    db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status pesanan berhasil diupdate!" });
    });
});

// Transaksi Pembayaran dengan Midtrans
app.post('/payments/create', authenticateToken, (req, res) => {
    const { order_id, total_harga } = req.body;

    if (!order_id || !total_harga) {
        return res.status(400).json({ error: "order_id dan total_harga wajib diisi!" });
    }

    let parameter = {
        "transaction_details": {
            "order_id": String(order_id),
            "gross_amount": parseInt(total_harga)
        },
        "customer_details": {
            "first_name": req.user ? req.user.nama : "Customer",
            "email": req.user ? req.user.email : "customer@mail.com"
        },
        "usage_limit": 1
    };

    console.log("--- Mengirim Request ke Midtrans ---");

    snap.createTransaction(parameter)
        .then((transaction) => {
            console.log("Berhasil mendapatkan Token!");
            res.json({
                message: "Transaksi berhasil dibuat",
                token: transaction.token,
                redirect_url: transaction.redirect_url
            });
        })
        .catch((e) => {
            console.error("!!! ERROR MIDTRANS !!!");
            console.error("Status Code:", e.httpStatusCode);
            console.error("Message:", e.message);

            if (e.ApiResponse) {
                console.error("Detail API:", JSON.stringify(e.ApiResponse, null, 2));
            }

            res.status(e.httpStatusCode || 500).json({
                error: e.message,
                details: e.ApiResponse ? e.ApiResponse.error_messages : null
            });
        });
});

// Midtrans Webhook untuk Update Status Pembayaran
app.post('/payments/notification', (req, res) => {
    const notificationJson = req.body;

    snap.transaction.notification(notificationJson)
        .then((statusResponse) => {
            const orderId = statusResponse.order_id;
            const transactionStatus = statusResponse.transaction_status;
            const fraudStatus = statusResponse.fraud_status;

            let dbOrderId = orderId;
            if (orderId && orderId.startsWith('ORDER-')) {
                const parts = orderId.split('-');
                dbOrderId = parts[1];
            }

            console.log(`Webhook Received: Order ID: ${orderId} (DB ID: ${dbOrderId}), Status: ${transactionStatus}`);

            let finalStatus = 'Pending';
            if (transactionStatus === 'capture') {
                if (fraudStatus === 'challenge') {
                    finalStatus = 'Challenge';
                } else if (fraudStatus === 'accept') {
                    finalStatus = 'Success';
                }
            } else if (transactionStatus === 'settlement') {
                finalStatus = 'Success';
            } else if (transactionStatus === 'cancel' || transactionStatus === 'deny' || transactionStatus === 'expire') {
                finalStatus = 'Failed';
            } else if (transactionStatus === 'pending') {
                finalStatus = 'Pending';
            }

            const updateQuery = 'UPDATE orders SET status = ? WHERE id = ?';
            db.query(updateQuery, [finalStatus, dbOrderId], (err, result) => {
                if (err) {
                    console.error("Gagal mengupdate status pesanan:", err.message);
                    return res.status(500).json({ error: err.message });
                }

                console.log(`Order ${dbOrderId} berhasil diupdate ke status: ${finalStatus}`);
                res.json({ message: "Notification handled successfully!" });

                // SOCKET.IO: Emit status pembayaran ke room user & admin
                const paymentData = {
                    orderId: dbOrderId,
                    status: finalStatus,
                    timestamp: new Date().toISOString()
                };

                io.to(`order_${dbOrderId}`).emit('payment_status_update', paymentData);
                console.log(`[Socket.IO] Emitted payment_status_update to order_${dbOrderId}: ${finalStatus}`);

                io.to('admin_room').emit('order_status_changed', paymentData);
                console.log(`[Socket.IO] Emitted order_status_changed to admin_room`);
            });
        });
});


// ==========================================
// 4. NOTIFICATION SERVICE ENDPOINTS
// ==========================================

// Broadcast Notification (Admin)
app.post('/notifications/broadcast', authenticateToken, (req, res) => {
    const { pesan } = req.body;
    if (!pesan) return res.status(400).json({ message: "Pesan tidak boleh kosong!" });

    db.query('INSERT INTO notifications (pesan) VALUES (?)', [pesan], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Broadcast berhasil dikirim dan disimpan!" });
    });
});

// Get Notifications (User & Admin)
app.get('/notifications', authenticateToken, (req, res) => {
    db.query('SELECT * FROM notifications ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({
            message: "Daftar notifikasi berhasil diambil",
            notifications: results
        });
    });
});


// ==========================================
// SOCKET.IO EVENT HANDLERS
// ==========================================
io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Admin join room
    socket.on('join_admin', () => {
        socket.join('admin_room');
        console.log(`[Socket.IO] ${socket.id} joined admin_room`);
    });

    // Admin leave room
    socket.on('leave_admin', () => {
        socket.leave('admin_room');
        console.log(`[Socket.IO] ${socket.id} left admin_room`);
    });

    // User join order room (untuk listen status pembayaran)
    socket.on('join_order_room', (orderId) => {
        const room = `order_${orderId}`;
        socket.join(room);
        console.log(`[Socket.IO] ${socket.id} joined ${room}`);
    });

    // User leave order room
    socket.on('leave_order_room', (orderId) => {
        const room = `order_${orderId}`;
        socket.leave(room);
        console.log(`[Socket.IO] ${socket.id} left ${room}`);
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
        console.log(`[Socket.IO] Client disconnected: ${socket.id} (${reason})`);
    });

    // Handle error
    socket.on('error', (error) => {
        console.error(`[Socket.IO] Error from ${socket.id}:`, error.message);
    });
});


// ==========================================
// START SERVER
// ==========================================
const PORT = process.env.GATEWAY_PORT || 5000;
server.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 UNIFIED BACKEND SERVER IS RUNNING ON PORT ${PORT}`);
    console.log(`Database target: ${process.env.DB_NAME || 'IAE'}`);
    console.log(`Static uploads dir: /uploads`);
    console.log(`==================================================`);
});
