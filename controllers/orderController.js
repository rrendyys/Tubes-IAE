const OrderService = require('../services/orderService');

// Controller untuk formatting response JSON order, payment, dan admin endpoints
const OrderController = {
    // POST /orders/checkout
    checkout: (req, res) => {
        const userId = req.user.id;
        const userName = req.user.nama || 'Customer';
        const userEmail = req.user.email || 'customer@mail.com';

        OrderService.checkout(userId, userName, userEmail, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'empty_cart') return res.status(400).json({ message: "Keranjang kosong!" });

            // Socket.IO: Emit event pesanan baru ke admin
            const io = req.app.get('io');
            io.to('admin_room').emit('new_order', data.orderData);
            console.log(`[Socket.IO] Emitted new_order #${data.orderData.order_id} to admin_room`);

            res.json(data.response);
        });
    },

    // GET /orders/my-orders
    getMyOrders: (req, res) => {
        OrderService.getMyOrders(req.user.id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) {
                return res.status(404).json({ message: "Detail pesanan tidak ditemukan!" });
            }
            res.json(results);
        });
    },

    // GET /orders/details/:id
    getOrderDetails: (req, res) => {
        OrderService.getOrderDetails(req.params.id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // POST /orders/update-status
    updateStatusFromFrontend: (req, res) => {
        const { order_id, status } = req.body;
        const userId = req.user.id;

        OrderService.updateStatusFromFrontend(order_id, userId, status, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'not_found') return res.status(404).json({ message: "Pesanan tidak ditemukan atau Anda tidak berhak!" });

            // Socket.IO: Emit ke admin agar dashboard terupdate realtime
            const io = req.app.get('io');
            io.to('admin_room').emit('order_status_changed', { order_id, status });

            res.json({ message: "Status pesanan berhasil diperbarui!" });
        });
    },

    // GET /orders/check-stock/:product_id
    checkStock: (req, res) => {
        OrderService.checkStock(req.params.product_id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) return res.status(404).json({ message: "Produk tidak ditemukan" });
            res.json(results[0]);
        });
    },

    // PATCH /orders/history/:id (Admin)
    updateStatusAdmin: (req, res) => {
        const { status } = req.body;
        OrderService.updateStatusAdmin(req.params.id, status, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Status pesanan berhasil diupdate!" });
        });
    },

    // GET /admin/revenue (Admin Only)
    getRevenue: (req, res) => {
        OrderService.getRevenue((err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(result[0]);
        });
    },

    // GET /admin/sales-logs (Admin Only)
    getSalesLogs: (req, res) => {
        OrderService.getSalesLogs((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // GET /admin/best-seller (Admin Only)
    getBestSeller: (req, res) => {
        OrderService.getBestSeller((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // GET /admin/monthly-sales (Admin Only)
    getMonthlySales: (req, res) => {
        OrderService.getMonthlySales((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // GET /admin/revenue-analytics (Admin Only)
    getRevenueAnalytics: (req, res) => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Akses khusus Admin!" });
        }

        const { period } = req.query;
        OrderService.getRevenueAnalytics(period, (err, data) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(data);
        });
    },

    // POST /payments/create
    createPayment: (req, res) => {
        const { order_id, total_harga } = req.body;

        if (!order_id || !total_harga) {
            return res.status(400).json({ error: "order_id dan total_harga wajib diisi!" });
        }

        const userName = req.user ? req.user.nama : "Customer";
        const userEmail = req.user ? req.user.email : "customer@mail.com";

        OrderService.createPayment(order_id, total_harga, userName, userEmail, (err, data) => {
            if (err) {
                return res.status(err.httpStatusCode || 500).json({
                    error: err.error,
                    details: err.details
                });
            }
            res.json(data);
        });
    },

    // POST /payments/notification (Midtrans Webhook)
    handlePaymentNotification: (req, res) => {
        OrderService.handlePaymentNotification(req.body, (err, paymentData) => {
            if (err) return res.status(500).json({ error: err.message });

            res.json({ message: "Notification handled successfully!" });

            // Socket.IO: Emit status pembayaran ke room user & admin
            const io = req.app.get('io');
            io.to(`order_${paymentData.orderId}`).emit('payment_status_update', paymentData);
            console.log(`[Socket.IO] Emitted payment_status_update to order_${paymentData.orderId}: ${paymentData.status}`);

            io.to('admin_room').emit('order_status_changed', paymentData);
            console.log(`[Socket.IO] Emitted order_status_changed to admin_room`);
        });
    }
};

module.exports = OrderController;
