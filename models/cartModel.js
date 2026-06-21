const db = require('../config/database');

// Model untuk tabel cart
const CartModel = {
    // INSERT item ke cart
    addItem: (userId, productId, quantity, callback) => {
        const query = 'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)';
        db.query(query, [userId, productId, quantity || 1], callback);
    },

    // SELECT isi cart user (JOIN perfumes)
    getByUserId: (userId, callback) => {
        const query = `
            SELECT cart.id, perfumes.nama_parfum, perfumes.brand, perfumes.harga, perfumes.gambar, cart.quantity 
            FROM cart 
            JOIN perfumes ON cart.product_id = perfumes.id 
            WHERE cart.user_id = ?`;
        db.query(query, [userId], callback);
    },

    // UPDATE quantity item di cart
    updateQuantity: (cartId, userId, quantity, callback) => {
        db.query('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
            [quantity, cartId, userId], callback);
    },

    // DELETE item dari cart
    deleteItem: (cartId, userId, callback) => {
        db.query('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, userId], callback);
    },

    // DELETE semua item cart user (untuk checkout)
    clearByUserId: (userId, callback) => {
        db.query('DELETE FROM cart WHERE user_id = ?', [userId], callback);
    }
};

module.exports = CartModel;
