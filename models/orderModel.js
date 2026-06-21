const db = require('../config/database');

// Model untuk tabel orders & order_items
const OrderModel = {
    // SELECT cart items untuk checkout (JOIN perfumes)
    getCartItemsForCheckout: (userId, callback) => {
        const query = `
            SELECT c.product_id, c.quantity, p.harga 
            FROM cart c JOIN perfumes p ON c.product_id = p.id 
            WHERE c.user_id = ?`;
        db.query(query, [userId], callback);
    },

    // INSERT order baru
    create: (userId, totalHarga, callback) => {
        db.query('INSERT INTO orders (user_id, total_harga, status, created_at) VALUES (?, ?, "Pending", NOW())',
            [userId, totalHarga], callback);
    },

    // INSERT order items (bulk)
    createItems: (values, callback) => {
        db.query('INSERT INTO order_items (order_id, product_id, quantity) VALUES ?', [values], callback);
    },

    // SELECT orders by user id
    getByUserId: (userId, callback) => {
        db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId], callback);
    },

    // SELECT order details (JOIN perfumes)
    getDetails: (orderId, callback) => {
        const query = `
            SELECT oi.*, p.nama_parfum, p.brand 
            FROM order_items oi
            LEFT JOIN perfumes p ON oi.product_id = p.id
            WHERE oi.order_id = ?`;
        db.query(query, [orderId], callback);
    },

    // UPDATE status order
    updateStatus: (orderId, status, callback) => {
        db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId], callback);
    },

    // SELECT order by id dan user id (untuk verifikasi kepemilikan)
    getByIdAndUserId: (orderId, userId, callback) => {
        db.query('SELECT * FROM orders WHERE id = ? AND user_id = ?', [orderId, userId], callback);
    },

    // SELECT order items by order id
    getOrderItems: (orderId, callback) => {
        db.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [orderId], callback);
    },

    // UPDATE stok produk (kurangi setelah pembayaran sukses)
    updateStock: (productId, quantity) => {
        db.query('UPDATE perfumes SET stok = GREATEST(stok - ?, 0) WHERE id = ?', [quantity, productId]);
    },

    // SELECT stok produk
    checkStock: (productId, callback) => {
        db.query('SELECT nama_parfum, stok FROM perfumes WHERE id = ?', [productId], callback);
    },

    // SELECT total pendapatan
    getRevenue: (callback) => {
        db.query('SELECT SUM(total_harga) AS total_pendapatan, COUNT(*) AS total_transaksi FROM orders WHERE status IN ("Success", "success")', callback);
    },

    // SELECT sales logs (JOIN users, limit 50)
    getSalesLogs: (callback) => {
        const query = `
            SELECT o.id, o.total_harga, o.status, o.created_at, u.nama as customer_name
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
            LIMIT 50`;
        db.query(query, callback);
    },

    // SELECT best seller products
    getBestSeller: (callback) => {
        const query = `
            SELECT p.nama_parfum, p.brand, p.harga, SUM(oi.quantity) as total_sold
            FROM order_items oi
            JOIN perfumes p ON oi.product_id = p.id
            GROUP BY oi.product_id, p.nama_parfum, p.brand, p.harga
            ORDER BY total_sold DESC
            LIMIT 10`;
        db.query(query, callback);
    },

    // SELECT monthly sales
    getMonthlySales: (callback) => {
        const query = `
            SELECT DATE_FORMAT(created_at, '%b') as month, SUM(total_harga) as sales 
            FROM orders 
            WHERE status IN ('Success', 'success')
            GROUP BY DATE_FORMAT(created_at, '%b'), MONTH(created_at)
            ORDER BY MONTH(created_at) ASC`;
        db.query(query, callback);
    },

    // SELECT total revenue by date condition
    getRevenueByCondition: (dateCondition, callback) => {
        const query = `
            SELECT SUM(total_harga) as total_revenue, COUNT(*) as total_orders
            FROM orders 
            WHERE status IN ('Success', 'success') AND ${dateCondition}`;
        db.query(query, callback);
    },

    // SELECT bar chart data by date condition
    getBarChartData: (selectClause, dateCondition, groupByClause, orderByClause, callback) => {
        const query = `
            SELECT ${selectClause}
            FROM orders
            WHERE status IN ('Success', 'success') AND ${dateCondition}
            GROUP BY ${groupByClause}
            ORDER BY ${orderByClause}`;
        db.query(query, callback);
    },

    // SELECT pie chart data (top 5 best seller)
    getPieChartData: (joinDateCondition, callback) => {
        const query = `
            SELECT p.nama_parfum as name, SUM(oi.quantity) as value
            FROM order_items oi
            JOIN perfumes p ON oi.product_id = p.id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.status IN ('Success', 'success') AND ${joinDateCondition}
            GROUP BY oi.product_id, p.nama_parfum
            ORDER BY value DESC
            LIMIT 5`;
        db.query(query, callback);
    }
};

module.exports = OrderModel;
