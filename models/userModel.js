const db = require('../config/database');

// Model untuk tabel users & password_resets
const UserModel = {
    // INSERT user baru
    create: (data, callback) => {
        const query = 'INSERT INTO users (nama, email, password, role, no_hp, alamat) VALUES (?, ?, ?, ?, ?, ?)';
        db.query(query, [data.nama, data.email, data.password, data.role || 'user', data.no_hp, data.alamat], callback);
    },

    // SELECT user by email
    findByEmail: (email, callback) => {
        db.query('SELECT * FROM users WHERE email = ?', [email], callback);
    },

    // SELECT user profile by id
    findById: (id, callback) => {
        db.query('SELECT id, nama, email, role, no_hp, alamat FROM users WHERE id = ?', [id], callback);
    },

    // SELECT semua user (admin)
    getAll: (callback) => {
        db.query('SELECT id, nama, email, role, created_at FROM users', callback);
    },

    // UPDATE status user (active/blocked)
    updateStatus: (id, status, callback) => {
        db.query('UPDATE users SET status = ? WHERE id = ?', [status, id], callback);
    },

    // SELECT statistik user
    getStats: (callback) => {
        const query = `
            SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_users,
                SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended_users
            FROM users`;
        db.query(query, callback);
    },

    // UPDATE profil user
    updateProfile: (id, data, callback) => {
        db.query('UPDATE users SET nama = ?, no_hp = ?, alamat = ? WHERE id = ?',
            [data.nama, data.no_hp, data.alamat, id], callback);
    },

    // UPDATE password user
    updatePassword: (id, hashedPassword, callback) => {
        db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id], callback);
    },

    // Invalidate semua reset code lama
    invalidateOldResets: (userId, callback) => {
        db.query('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [userId], callback);
    },

    // INSERT reset code baru
    createPasswordReset: (userId, code, expiresAt, callback) => {
        db.query('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
            [userId, code, expiresAt], callback);
    },

    // SELECT reset code yang masih valid
    findValidResetCode: (userId, code, callback) => {
        db.query(
            'SELECT * FROM password_resets WHERE user_id = ? AND token = ? AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
            [userId, code], callback);
    },

    // UPDATE reset code jadi used
    markResetUsed: (resetId, callback) => {
        db.query('UPDATE password_resets SET used = 1 WHERE id = ?', [resetId], callback);
    }
};

module.exports = UserModel;
