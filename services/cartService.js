const CartModel = require('../models/cartModel');

// Service untuk business logic Cart
const CartService = {
    // Tambah item ke cart
    addItem: (userId, productId, quantity, callback) => {
        CartModel.addItem(userId, productId, quantity, callback);
    },

    // Lihat isi cart user
    getCart: (userId, callback) => {
        CartModel.getByUserId(userId, callback);
    },

    // Update quantity item
    updateQuantity: (cartId, userId, quantity, callback) => {
        CartModel.updateQuantity(cartId, userId, quantity, callback);
    },

    // Hapus item dari cart
    deleteItem: (cartId, userId, callback) => {
        CartModel.deleteItem(cartId, userId, callback);
    }
};

module.exports = CartService;
