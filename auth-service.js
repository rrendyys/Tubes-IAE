const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
app.use(express.json());

const cors = require('cors');
app.use(cors());

// Koneksi ke Database MySQL
const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'IAE'
});

db.connect(err => {
    if (err) {
        console.error('Auth Service gagal konek ke DB:', err.message);
        return;
    }
    console.log('Auth Service terhubung ke Database: ' + (process.env.DB_NAME || 'IAE'));
});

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

// 1. ENDPOINT REGISTRASI
app.post('/auth/register', async (req, res) => {
    try {
        const { nama, email, password, role, no_hp, alamat } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = 'INSERT INTO users (nama, email, password, role, no_hp, alamat) VALUES (?, ?, ?, ?, ?, ?)';
        db.query(query, [nama, email, hashedPassword, role || 'user', no_hp, alamat], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "User berhasil didaftarkan!" });
        });
    } catch (error) {
        res.status(500).json({ error: "Terjadi kesalahan server saat registrasi" });
    }
});

// 2. ENDPOINT LOGIN
app.post('/auth/login', (req, res) => {
    const { email, password } = req.body;

    const query = 'SELECT * FROM users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "User tidak ditemukan" });

        const user = results[0];
        
        try {
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) return res.status(401).json({ message: "Password salah" });

            const token = jwt.sign(
                { id: user.id, nama: user.nama, role: user.role }, 
                process.env.JWT_SECRET || 'rahasia_parfum', 
                { expiresIn: '1h' }
            );

            res.json({ 
                message: "Login Berhasil", 
                token,
                user: { id: user.id, nama: user.nama, role: user.role }
            });
        } catch (error) {
            res.status(500).json({ message: "Terjadi kesalahan pada server" });
        }
    });
});

// USER MANAGEMENT (ADMIN ONLY)

// A. GET ALL USERS (Admin Only)
app.get('/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: "Akses khusus admin!" });

    db.query('SELECT id, nama, email, role, created_at FROM users', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// B. UPDATE USER STATUS (Admin Only)
app.patch('/users/:id/status', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Cuma Admin yang bisa ganti status user!" });
    }

    const { status } = req.body; // 'active' atau 'blocked'
    const query = 'UPDATE users SET status = ? WHERE id = ?';
    
    db.query(query, [status, req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ message: "User gak ketemu" });
        res.json({ message: `Status user ID ${req.params.id} sekarang jadi ${status}` });
    });
});

// C. GET USER STATISTICS (Admin Only)
app.get('/admin/user-stats', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: "Akses khusus Admin!" });
    }

    const query = `
        SELECT 
            COUNT(*) as total_users,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_users,
            SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended_users
        FROM users`;

    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: results[0] });
    });
});

// D. GET USER PROFILE
app.get('/auth/profile', authenticateToken, (req, res) => {
    db.query('SELECT id, nama, email, role, no_hp, alamat FROM users WHERE id = ?', [req.user.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

// 3. ENDPOINT UPDATE USER PROFILE
app.patch('/auth/update-profile', authenticateToken, (req, res) => {
    const { nama, no_hp, alamat } = req.body;
    db.query('UPDATE users SET nama = ?, no_hp = ?, alamat = ? WHERE id = ?', 
    [nama, no_hp, alamat, req.user.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Profil berhasil diperbarui!" });
    });
});

// 4. ENDPOINT UPDATE PASSWORD
app.patch('/auth/update-password', authenticateToken, async (req, res) => {
    const { newPassword } = req.body;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Password berhasil diganti!" });
    });
});

// 5. ENDPOINT FORGOT PASSWORD — generates a 6-digit OTP code
app.post('/auth/forgot-password', (req, res) => {
    const { email } = req.body;
    
    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Email tidak terdaftar!" });

        const user = results[0];
        // Generate 6-digit OTP code
        const resetCode = crypto.randomInt(100000, 999999).toString();
        // Expires in 15 minutes
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // Invalidate any existing reset codes for this user
        db.query('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [user.id], () => {
            // Insert new reset code
            db.query(
                'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
                [user.id, resetCode, expiresAt],
                (err) => {
                    if (err) return res.status(500).json({ error: err.message });

                    res.json({ 
                        message: `Kode reset password telah dikirim ke ${email}.`,
                        // In production, this would be sent via email.
                        // For demo purposes, we return it directly:
                        resetCode: resetCode,
                        expiresIn: '15 menit'
                    });
                }
            );
        });
    });
});

// 6. ENDPOINT VERIFY RESET CODE
app.post('/auth/verify-reset-code', (req, res) => {
    const { email, code } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "Email tidak terdaftar!" });

        const user = results[0];

        db.query(
            'SELECT * FROM password_resets WHERE user_id = ? AND token = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
            [user.id, code],
            (err, resetResults) => {
                if (err) return res.status(500).json({ error: err.message });
                if (resetResults.length === 0) {
                    return res.status(400).json({ message: "Kode tidak valid atau sudah kadaluarsa!" });
                }

                // Generate a temporary JWT token for the reset operation
                const resetToken = jwt.sign(
                    { id: user.id, resetId: resetResults[0].id, purpose: 'password-reset' },
                    process.env.JWT_SECRET || 'rahasia_parfum',
                    { expiresIn: '15m' }
                );

                res.json({
                    message: "Kode valid! Silakan masukkan password baru.",
                    resetToken
                });
            }
        );
    });
});

// 7. ENDPOINT RESET PASSWORD — set new password using reset token
app.post('/auth/reset-password', async (req, res) => {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
        return res.status(400).json({ message: "Token dan password baru harus diisi!" });
    }

    try {
        const decoded = jwt.verify(resetToken, process.env.JWT_SECRET || 'rahasia_parfum');
        
        if (decoded.purpose !== 'password-reset') {
            return res.status(400).json({ message: "Token tidak valid untuk reset password!" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, decoded.id], (err) => {
            if (err) return res.status(500).json({ error: err.message });

            // Mark reset code as used
            db.query('UPDATE password_resets SET used = 1 WHERE id = ?', [decoded.resetId]);

            res.json({ message: "Password berhasil direset! Silakan login dengan password baru." });
        });
    } catch (error) {
        return res.status(400).json({ message: "Token reset tidak valid atau sudah kadaluarsa!" });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Auth service running on port ${PORT}`);
});