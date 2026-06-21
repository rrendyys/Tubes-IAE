const db = require('../config/database');

// Model untuk tabel notifications
const NotificationModel = {
    // INSERT notifikasi baru
    create: (pesan, callback) => {
        db.query('INSERT INTO notifications (pesan) VALUES (?)', [pesan], callback);
    },

    // SELECT semua notifikasi (terbaru dulu)
    getAll: (callback) => {
        db.query('SELECT * FROM notifications ORDER BY created_at DESC', callback);
    }
};

module.exports = NotificationModel;
