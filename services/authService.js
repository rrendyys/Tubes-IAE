const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const UserModel = require('../models/userModel');

// Service untuk business logic Auth
const AuthService = {
    // Registrasi user baru (hash password lalu simpan)
    register: (data, callback) => {
        bcrypt.hash(data.password, 10)
            .then(hashedPassword => {
                UserModel.create({ ...data, password: hashedPassword }, (err, result) => {
                    if (err) return callback(err);
                    callback(null, result);
                });
            })
            .catch(err => callback(err));
    },

    // Login (cek email, bandingkan password, generate JWT)
    login: (email, password, callback) => {
        UserModel.findByEmail(email, (err, results) => {
            if (err) return callback(err);
            if (results.length === 0) return callback(null, null, 'not_found');

            const user = results[0];
            bcrypt.compare(password, user.password)
                .then(isMatch => {
                    if (!isMatch) return callback(null, null, 'wrong_password');

                    const token = jwt.sign(
                        { id: user.id, nama: user.nama, role: user.role },
                        process.env.JWT_SECRET || 'rahasia_parfum',
                        { expiresIn: '1h' }
                    );

                    callback(null, {
                        token,
                        user: { id: user.id, nama: user.nama, role: user.role }
                    });
                })
                .catch(err => callback(err));
        });
    },

    // Get profil user by id
    getProfile: (userId, callback) => {
        UserModel.findById(userId, callback);
    },

    // Update profil user
    updateProfile: (userId, data, callback) => {
        UserModel.updateProfile(userId, data, callback);
    },

    // Update password (hash lalu update)
    updatePassword: (userId, newPassword, callback) => {
        bcrypt.hash(newPassword, 10)
            .then(hashedPassword => {
                UserModel.updatePassword(userId, hashedPassword, callback);
            })
            .catch(err => callback(err));
    },

    // Forgot password (generate reset code)
    forgotPassword: (email, callback) => {
        UserModel.findByEmail(email, (err, results) => {
            if (err) return callback(err);
            if (results.length === 0) return callback(null, null, 'not_found');

            const user = results[0];
            const resetCode = crypto.randomInt(100000, 999999).toString();
            const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

            UserModel.invalidateOldResets(user.id, () => {
                UserModel.createPasswordReset(user.id, resetCode, expiresAt, (err) => {
                    if (err) return callback(err);
                    callback(null, { email, resetCode, expiresIn: '15 menit' });
                });
            });
        });
    },

    // Verify reset code
    verifyResetCode: (email, code, callback) => {
        UserModel.findByEmail(email, (err, results) => {
            if (err) return callback(err);
            if (results.length === 0) return callback(null, null, 'email_not_found');

            const user = results[0];
            UserModel.findValidResetCode(user.id, code, (err, resetResults) => {
                if (err) return callback(err);
                if (resetResults.length === 0) return callback(null, null, 'invalid_code');

                const resetToken = jwt.sign(
                    { id: user.id, resetId: resetResults[0].id, purpose: 'password-reset' },
                    process.env.JWT_SECRET || 'rahasia_parfum',
                    { expiresIn: '15m' }
                );

                callback(null, { resetToken });
            });
        });
    },

    // Reset password (verify token, hash, update)
    resetPassword: (resetToken, newPassword, callback) => {
        if (!resetToken || !newPassword) {
            return callback(null, null, 'missing_fields');
        }

        try {
            const decoded = jwt.verify(resetToken, process.env.JWT_SECRET || 'rahasia_parfum');
            if (decoded.purpose !== 'password-reset') {
                return callback(null, null, 'invalid_purpose');
            }

            bcrypt.hash(newPassword, 10)
                .then(hashedPassword => {
                    UserModel.updatePassword(decoded.id, hashedPassword, (err) => {
                        if (err) return callback(err);
                        UserModel.markResetUsed(decoded.resetId);
                        callback(null, { success: true });
                    });
                })
                .catch(err => callback(err));
        } catch (error) {
            callback(null, null, 'token_expired');
        }
    },

    // Get all users (admin)
    getAllUsers: (callback) => {
        UserModel.getAll(callback);
    },

    // Update user status (admin)
    updateUserStatus: (userId, status, callback) => {
        UserModel.updateStatus(userId, status, callback);
    },

    // Get user statistics (admin)
    getUserStats: (callback) => {
        UserModel.getStats(callback);
    }
};

module.exports = AuthService;
