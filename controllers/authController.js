const AuthService = require('../services/authService');

// Controller untuk formatting response JSON auth endpoints
const AuthController = {
    // POST /auth/register
    register: (req, res) => {
        AuthService.register(req.body, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ message: "User berhasil didaftarkan!" });
        });
    },

    // POST /auth/login
    login: (req, res) => {
        const { email, password } = req.body;
        AuthService.login(email, password, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'not_found') return res.status(404).json({ message: "User tidak ditemukan" });
            if (errorType === 'wrong_password') return res.status(401).json({ message: "Password salah" });
            if (errorType) return res.status(500).json({ message: "Terjadi kesalahan pada server" });

            res.json({
                message: "Login Berhasil",
                token: data.token,
                user: data.user
            });
        });
    },

    // GET /users (Admin Only)
    getAllUsers: (req, res) => {
        if (req.user.role !== 'admin') return res.status(403).json({ message: "Akses khusus admin!" });

        AuthService.getAllUsers((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    },

    // PATCH /users/:id/status (Admin Only)
    updateUserStatus: (req, res) => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Cuma Admin yang bisa ganti status user!" });
        }

        const { status } = req.body;
        AuthService.updateUserStatus(req.params.id, status, (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            if (result.affectedRows === 0) return res.status(404).json({ message: "User gak ketemu" });
            res.json({ message: `Status user ID ${req.params.id} sekarang jadi ${status}` });
        });
    },

    // GET /admin/user-stats (Admin Only)
    getUserStats: (req, res) => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Akses khusus Admin!" });
        }

        AuthService.getUserStats((err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ data: results[0] });
        });
    },

    // GET /auth/profile
    getProfile: (req, res) => {
        AuthService.getProfile(req.user.id, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results[0]);
        });
    },

    // PATCH /auth/update-profile
    updateProfile: (req, res) => {
        const { nama, no_hp, alamat } = req.body;
        AuthService.updateProfile(req.user.id, { nama, no_hp, alamat }, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Profil berhasil diperbarui!" });
        });
    },

    // PATCH /auth/update-password
    updatePassword: (req, res) => {
        const { newPassword } = req.body;
        AuthService.updatePassword(req.user.id, newPassword, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Password berhasil diganti!" });
        });
    },

    // POST /auth/forgot-password
    forgotPassword: (req, res) => {
        const { email } = req.body;
        AuthService.forgotPassword(email, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'not_found') return res.status(404).json({ message: "Email tidak terdaftar!" });

            res.json({
                message: `Kode reset password telah dikirim ke ${data.email}.`,
                resetCode: data.resetCode,
                expiresIn: data.expiresIn
            });
        });
    },

    // POST /auth/verify-reset-code
    verifyResetCode: (req, res) => {
        const { email, code } = req.body;
        AuthService.verifyResetCode(email, code, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'email_not_found') return res.status(404).json({ message: "Email tidak terdaftar!" });
            if (errorType === 'invalid_code') return res.status(400).json({ message: "Kode tidak valid atau sudah kadaluarsa!" });

            res.json({
                message: "Kode valid! Silakan masukkan password baru.",
                resetToken: data.resetToken
            });
        });
    },

    // POST /auth/reset-password
    resetPassword: (req, res) => {
        const { resetToken, newPassword } = req.body;
        AuthService.resetPassword(resetToken, newPassword, (err, data, errorType) => {
            if (err) return res.status(500).json({ error: err.message });
            if (errorType === 'missing_fields') return res.status(400).json({ message: "Token dan password baru harus diisi!" });
            if (errorType === 'invalid_purpose') return res.status(400).json({ message: "Token tidak valid untuk reset password!" });
            if (errorType === 'token_expired') return res.status(400).json({ message: "Token reset tidak valid atau sudah kadaluarsa!" });

            res.json({ message: "Password berhasil direset! Silakan login dengan password baru." });
        });
    }
};

module.exports = AuthController;
