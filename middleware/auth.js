const jwt = require('jsonwebtoken');

// Middleware untuk Verifikasi Token JWT
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: "Token hilang! Silakan login kembali." });

    jwt.verify(token, process.env.JWT_SECRET || 'rahasia_parfum', (err, user) => {
        if (err) return res.status(403).json({ message: "Token tidak valid atau kadaluarsa!" });
        req.user = user;
        next();
    });
};

module.exports = authenticateToken;
