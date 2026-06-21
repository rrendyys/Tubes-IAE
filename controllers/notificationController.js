const NotificationService = require('../services/notificationService');

// Controller untuk formatting response JSON notification endpoints
const NotificationController = {
    // POST /notifications/broadcast (Admin)
    broadcast: (req, res) => {
        const { pesan } = req.body;
        if (!pesan) return res.status(400).json({ message: "Pesan tidak boleh kosong!" });

        NotificationService.broadcast(pesan, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Broadcast berhasil dikirim dan disimpan!" });
        });
    },

    // GET /notifications
    getAll: (req, res) => {
        NotificationService.getAll((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                message: "Daftar notifikasi berhasil diambil",
                notifications: results
            });
        });
    }
};

module.exports = NotificationController;
