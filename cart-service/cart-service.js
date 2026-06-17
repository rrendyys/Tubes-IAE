const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');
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

app.use(express.json());

const cors = require('cors');
app.use(cors());

// Konfigurasi Midtrans
const midtransClient = require('midtrans-client');
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || 'SB-Mid-client-v9lXDHSHi2HGqIv9';
let snap = new midtransClient.Snap({
    isProduction : false,
    serverKey : process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-2s0GJ3QrMJ3imgnVbc4q4upp',
    clientKey : MIDTRANS_CLIENT_KEY
});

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
app.post(['/cart', '/cart/add', '/add'], authenticateToken, (req, res) => {
    const { product_id, produk_id, quantity, jumlah } = req.body;
    const finalProductId = product_id || produk_id;
    const finalQuantity = parseInt(quantity || jumlah || 1);
    const user_id = req.user.id;

    if (!finalProductId) return res.status(400).json({ message: "Product ID harus diisi!" });

    // Check if item already exists in cart for this user
    db.query('SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?', [user_id, finalProductId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });

        if (results.length > 0) {
            const newQuantity = results[0].quantity + finalQuantity;
            db.query('UPDATE cart SET quantity = ? WHERE id = ?', [newQuantity, results[0].id], (updateErr) => {
                if (updateErr) return res.status(500).json({ error: updateErr.message });
                res.status(200).json({ message: "Berhasil menambahkan parfum ke keranjang!" });
            });
        } else {
            const query = 'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)';
            db.query(query, [user_id, finalProductId, finalQuantity], (insertErr) => {
                if (insertErr) return res.status(500).json({ error: insertErr.message });
                res.status(201).json({ message: "Berhasil menambahkan parfum ke keranjang!" });
            });
        }
    });
});

// 2. LIHAT ISI CART
app.get('/cart', authenticateToken, (req, res) => {
    const user_id = req.user.id;
    const query = `
        SELECT cart.id, perfumes.id AS product_id, perfumes.nama_parfum AS nama, perfumes.brand, perfumes.harga, cart.quantity AS jumlah, perfumes.gambar 
        FROM cart 
        JOIN perfumes ON cart.product_id = perfumes.id 
        WHERE cart.user_id = ?`;

    db.query(query, [user_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ user_id: user_id, keranjang: results, items: results });
    });
});

// 3. UPDATE QUANTITY
const handleUpdateQuantity = (req, res) => {
    const { quantity, jumlah } = req.body;
    const finalQuantity = quantity !== undefined ? quantity : jumlah;
    const cartId = req.params.id;

    if (finalQuantity === undefined) {
        return res.status(400).json({ message: "Quantity atau jumlah harus diisi!" });
    }

    db.query('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?', 
    [finalQuantity, cartId, req.user.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
        res.json({ message: "Jumlah pesanan berhasil diupdate!" });
    });
};

app.patch('/cart/:id', authenticateToken, handleUpdateQuantity);
app.put('/cart/:id', authenticateToken, handleUpdateQuantity);

// 4. HAPUS ITEM DARI CART 
app.delete('/cart/:id', authenticateToken, (req, res) => {
    const cartId = req.params.id;
    db.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, req.user.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
        res.json({ message: "Item berhasil dihapus dari keranjang!" });
    });
});

// 5. CHECKOUT (Buat Pesanan + Midtrans Payment)
app.post('/orders/checkout', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const userName = req.user.nama || 'Customer';
    const userEmail = req.user.email || 'customer@mail.com';
    const getCartQuery = `
        SELECT c.product_id, c.quantity, p.harga, p.nama_parfum 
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

                    // === MIDTRANS: Buat transaksi pembayaran ===
                    const midtransOrderId = `ORDER-${orderId}-${Date.now()}`;
                    const itemDetails = cartItems.map(item => ({
                        id: String(item.product_id),
                        price: parseInt(item.harga),
                        quantity: item.quantity,
                        name: item.nama_parfum ? item.nama_parfum.substring(0, 50) : 'Parfum'
                    }));

                    const parameter = {
                        transaction_details: {
                            order_id: midtransOrderId,
                            gross_amount: parseInt(totalHarga)
                        },
                        item_details: itemDetails,
                        customer_details: {
                            first_name: userName,
                            email: userEmail
                        },
                        usage_limit: 1
                    };

                    snap.createTransaction(parameter)
                        .then((transaction) => {
                            console.log(`[Midtrans] Token berhasil dibuat untuk order #${orderId}`);
                            
                            // Simpan midtrans_order_id ke database
                            db.query('UPDATE orders SET midtrans_order_id = ? WHERE id = ?', 
                                [midtransOrderId, orderId], (updateErr) => {
                                    if (updateErr) console.error('Error saving midtrans_order_id:', updateErr.message);
                                });

                            res.json({ 
                                message: "Checkout berhasil!", 
                                order_id: orderId, 
                                total_bayar: totalHarga,
                                midtrans_token: transaction.token,
                                midtrans_redirect_url: transaction.redirect_url,
                                midtrans_client_key: MIDTRANS_CLIENT_KEY
                            });
                        })
                        .catch((e) => {
                            console.error('[Midtrans] Error:', e.message);
                            // Tetap return order_id meskipun Midtrans gagal
                            res.json({ 
                                message: "Checkout berhasil, tapi payment gateway error. Coba bayar manual.", 
                                order_id: orderId, 
                                total_bayar: totalHarga,
                                midtrans_error: e.message
                            });
                        });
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

        // === SOCKET.IO: Emit order status change to admin & order room ===
        const paymentData = {
            order_id: req.params.id,
            status: status,
            updated_at: new Date().toISOString()
        };
        io.to(`order_${req.params.id}`).emit('payment_status_update', paymentData);
        io.to('admin_room').emit('order_status_changed', paymentData);
        console.log(`[Socket.IO] Emitted status change for order #${req.params.id}: ${status}`);

        res.json({ message: "Status pesanan berhasil diupdate!" });
    });
});

// 10b. ADMIN SALES LOGS
app.get('/admin/sales-logs', authenticateToken, (req, res) => {
    const query = `
        SELECT o.id, o.id AS order_id, o.user_id, u.nama AS customer_name, 
               o.total_harga, o.status, o.created_at
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
        LIMIT 50`;
    
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 10c. ADMIN BEST SELLERS
app.get('/admin/best-seller', authenticateToken, (req, res) => {
    const query = `
        SELECT p.id, p.nama_parfum, p.brand, SUM(oi.quantity) AS total_sold
        FROM order_items oi
        JOIN perfumes p ON oi.product_id = p.id
        GROUP BY p.id, p.nama_parfum, p.brand
        ORDER BY total_sold DESC
        LIMIT 10`;
    
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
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
            const midtransOrderId = statusResponse.order_id; // e.g. "ORDER-123-1714300000"
            const transactionStatus = statusResponse.transaction_status;

            // Parse DB order ID dari format ORDER-{id}-{timestamp}
            let dbOrderId = midtransOrderId;
            const match = midtransOrderId.match(/^ORDER-(\d+)-/);
            if (match) {
                dbOrderId = match[1];
            }

            let finalStatus = 'Pending'; 

            if (transactionStatus == 'settlement' || transactionStatus == 'capture') {
                finalStatus = 'Paid'; 
            } else if (transactionStatus == 'expire' || transactionStatus == 'cancel') {
                finalStatus = 'Failed';
            }

            console.log(`[Midtrans Webhook] Order: ${midtransOrderId} -> DB ID: ${dbOrderId}, Status: ${transactionStatus} -> ${finalStatus}`);

            const query = 'UPDATE orders SET status = ? WHERE id = ?';
            db.query(query, [finalStatus, dbOrderId], (err, result) => {
                if (err) return res.status(500).json({ error: err.message });
                res.status(200).send('OK');

                // === SOCKET.IO: Emit status pembayaran ke user yang terkait ===
                const paymentData = {
                    order_id: dbOrderId,
                    status: finalStatus,
                    transaction_status: transactionStatus,
                    updated_at: new Date().toISOString()
                };
                io.to(`order_${dbOrderId}`).emit('payment_status_update', paymentData);
                console.log(`[Socket.IO] Emitted payment_status_update to order_${dbOrderId}: ${finalStatus}`);

                // Juga kirim ke admin room
                io.to('admin_room').emit('order_status_changed', paymentData);
                console.log(`[Socket.IO] Emitted order_status_changed to admin_room`);
            });
        })
        .catch((e) => {
            console.error('[Midtrans Webhook] Error processing notification:', e.message);
            res.status(500).json({ error: e.message });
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