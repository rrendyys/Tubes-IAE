const CartService = require('../services/cartService');

// Controller untuk formatting response JSON cart endpoints
const CartController = {
    // POST /cart
    addItem: (req, res) => {
        const { product_id, quantity } = req.body;
        const user_id = req.user.id;

        if (!product_id) return res.status(400).json({ message: "Product ID harus diisi!" });

        CartService.addItem(user_id, product_id, quantity, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "Berhasil menambahkan parfum ke keranjang!" });
        });
    },

    // GET /cart
    getCart: (req, res) => {
        const user_id = req.user.id;
        CartService.getCart(user_id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ user_id: user_id, keranjang: results });
        });
    },

    // PATCH /cart/:id
    updateQuantity: (req, res) => {
        const { quantity } = req.body;
        const cartId = req.params.id;

        CartService.updateQuantity(cartId, req.user.id, quantity, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
            res.json({ message: "Jumlah pesanan berhasil diupdate!" });
        });
    },

    // DELETE /cart/:id
    deleteItem: (req, res) => {
        const cartId = req.params.id;
        CartService.deleteItem(cartId, req.user.id, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ message: "Item tidak ditemukan!" });
            res.json({ message: "Item berhasil dihapus dari keranjang!" });
        });
    }
};

module.exports = CartController;
