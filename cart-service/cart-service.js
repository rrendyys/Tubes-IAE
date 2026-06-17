const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');
require('dotenv').config();

console.log('DB_HOST =', process.env.DB_HOST);
console.log('DB_USER =', process.env.DB_USER);
console.log('DB_NAME =', process.env.DB_NAME);

const app = express();
const server = http.createServer(app);

// Socket.IO Setup dengan CORS
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

app.use(express.json());

const cors = require('cors');
app.use(cors());

// Konfigurasi Midtrans
const midtransClient = require('midtrans-client');
let snap = new midtransClient.Snap({
    isProduction : false,
    serverKey : 'SB-Mid-server-2s0GJ3QrMJ3imgnVbc4q4upp',
    clientKey : 'SB-Mid-client-v9lXDHSHi2HGqIv9'
});
snap.apiConfig.serverKey = 'SB-Mid-server-Qsmr5cxxxxxxxx';

console.log('DB_HOST =', process.env.DB_HOST);
console.log('DB_USER =', process.env.DB_USER);
console.log('DB_NAME =', process.env.DB_NAME);

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect(err => {
    if (err) {
        console.error('Cart Service gagal konek ke DB:', err.message);
        return;
    }
    console.log('Cart Service terhubung ke Database: ' + process.env.DB_NAME);
});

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

// 1. MENAMBAHKAN ITEM KE CART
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

// 2. LIHAT ISI CART
app.get('/cart', authenticateToken, (req, res) => {
    const user_id = req.user.id;
    const query = `
        SELECT cart.id, perfumes.nama_parfum, perfumes.brand, perfumes.harga, perfumes.gambar, cart.quantity 
        FROM cart 
        JOIN perfumes ON cart.product_id = perfumes.id 
        WHERE cart.user_id = ?`;

    db.query(query, [user_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ user_id: user_id, items: results });
    });
});


// 3. UPDATE QUANTITY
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

// 4. HAPUS ITEM DARI CART 
app.delete('/cart/:id', authenticateToken, (req, res) => {
    const cartId = req.params.id;
    db.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, req.user.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
        res.json({ message: "Item berhasil dihapus dari keranjang!" });
    });
});

// 5. CHECKOUT (Buat Pesanan)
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
                    res.json({ message: "Checkout berhasil!", order_id: orderId, total_bayar: totalHarga });

                    // === SOCKET.IO: Emit event pesanan baru ke admin ===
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
                });
            });
        });
    });
});

//6. LIHAT RIWAYAT PESANAN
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

// 7. LIHAT DETAIL PESANAN (Admin & User)
app.get('/orders/details/:id', authenticateToken, (req, res) => {
    const orderId = req.params.id;
    const query = `
        SELECT oi.*, p.nama_parfum, p.brand 
        FROM order_items oi
        JOIN perfumes p ON oi.product_id = p.id
        WHERE oi.order_id = ?`;

    db.query(query, [orderId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 8. CHECK STOCK 
app.get('/orders/check-stock/:product_id', (req, res) => {
    db.query('SELECT nama_parfum, stok FROM perfumes WHERE id = ?', [req.params.product_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan" });
        res.json(results[0]);
    });
});

// 9. LIHAT PENDAPATAN (Admin)
app.get('/admin/revenue', authenticateToken, (req, res) => {
    db.query('SELECT SUM(total_harga) AS total_pendapatan, COUNT(*) AS total_transaksi FROM orders', (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(result[0]);
    });
});

// 10. UPDATE STATUS PESANAN (Admin)
app.patch('/orders/history/:id', authenticateToken, (req, res) => {
    const { status } = req.body;
    db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status pesanan berhasil diupdate!" });
    });
});

// 11. Transaksi Pembayaran dengan Midtrans
// Pastikan rute ini menggunakan authenticateToken agar 'req.user' tersedia
app.post('/payments/create', authenticateToken, (req, res) => {
    const { order_id, total_harga } = req.body;

    // Validasi input sederhana
    if (!order_id || !total_harga) {
        return res.status(400).json({ error: "order_id dan total_harga wajib diisi!" });
    }

    let parameter = {
        "transaction_details": {
            // TIPS: Gunakan prefix unik agar tidak error 'Duplicate Order ID' saat ngetes
            // Contoh: "ORDER-123-1714300000"
            "order_id": String(order_id), 
            "gross_amount": parseInt(total_harga) // Pastikan angka (integer)
        },
        "customer_details": {
            "first_name": req.user ? req.user.nama : "Customer",
            "email": req.user ? req.user.email : "customer@mail.com"
        },
        "usage_limit": 1 // Batasi penggunaan token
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
            // --- BAGIAN PALING PENTING UNTUK DEBUG ---
            console.error("!!! ERROR MIDTRANS !!!");
            console.error("Status Code:", e.httpStatusCode);
            console.error("Message:", e.message);
            
            // Jika ada detail dari API Midtrans, tampilkan di terminal
            if (e.ApiResponse) {
                console.error("Detail API:", JSON.stringify(e.ApiResponse, null, 2));
            }
            
            res.status(e.httpStatusCode || 500).json({ 
                error: e.message,
                details: e.ApiResponse ? e.ApiResponse.error_messages : null
            });
        });
});

// 12. Midtrans Webhook untuk Update Status Pembayaran
app.post('/payments/notification', (req, res) => {
    const notificationJson = req.body;

    snap.transaction.notification(notificationJson)
        .then((statusResponse) => {
            const orderId = statusResponse.order_id;
            const transactionStatus = statusResponse.transaction_status;

            let finalStatus = 'pending'; 

            if (transactionStatus == 'settlement' || transactionStatus == 'capture') {
                finalStatus = 'success'; 
            } else if (transactionStatus == 'expire' || transactionStatus == 'cancel') {
                finalStatus = 'failed';
            }

            const query = 'UPDATE orders SET status = ? WHERE id = ?';
            db.query(query, [finalStatus, orderId], (err, result) => {
                if (err) return res.status(500).json({ error: err.message });
                res.status(200).send('OK');

                // === SOCKET.IO: Emit status pembayaran ke user yang terkait ===
                const paymentData = {
                    order_id: orderId,
                    status: finalStatus,
                    transaction_status: transactionStatus,
                    updated_at: new Date().toISOString()
                };
                io.to(`order_${orderId}`).emit('payment_status_update', paymentData);
                console.log(`[Socket.IO] Emitted payment_status_update to order_${orderId}: ${finalStatus}`);

                // Juga kirim ke admin room
                io.to('admin_room').emit('order_status_changed', paymentData);
                console.log(`[Socket.IO] Emitted order_status_changed to admin_room`);
            });
        });
});

// ========================
// SOCKET.IO EVENT HANDLERS
// ========================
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

const PORT = 5003;
server.listen(PORT, () => {
    console.log(`Cart service running on port ${PORT}`);
    console.log(`[Socket.IO] WebSocket server ready on port ${PORT}`);
});