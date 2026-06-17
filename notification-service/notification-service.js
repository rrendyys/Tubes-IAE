const express = require('express');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(express.json());

const cors = require('cors');
app.use(cors());

const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'IAE'
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Token hilang!" });

    jwt.verify(token, process.env.JWT_SECRET || 'rahasia_parfum', (err, user) => {
        if (err) return res.status(403).json({ message: "Token tidak valid!" });
        req.user = user;
        next();
    });
};

// 1. ENDPOINT BROADCAST NOTIFICATION (Admin)
app.post('/notifications/broadcast', authenticateToken, (req, res) => {
    const { pesan } = req.body;
    if (!pesan) return res.status(400).json({ message: "Pesan tidak boleh kosong!" });

    db.query('INSERT INTO notifications (pesan) VALUES (?)', [pesan], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Broadcast berhasil dikirim dan disimpan!" });
    });
});

// 2. ENDPOINT GET NOTIFICATIONS (User & Admin)
app.get('/notifications', authenticateToken, (req, res) => {
    db.query('SELECT * FROM notifications ORDER BY created_at DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({
            message: "Daftar notifikasi berhasil diambil",
            notifications: results
        });
    });
});

const PORT = 5004;
app.listen(PORT, () => {
    console.log(`Notification service running on port ${PORT}`);
});