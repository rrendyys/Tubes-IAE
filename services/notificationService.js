const NotificationModel = require('../models/notificationModel');

// Service untuk business logic Notification
const NotificationService = {
    // Broadcast notifikasi baru
    broadcast: (pesan, callback) => {
        NotificationModel.create(pesan, callback);
    },

    // Get semua notifikasi
    getAll: (callback) => {
        NotificationModel.getAll(callback);
    }
};

module.exports = NotificationService;
