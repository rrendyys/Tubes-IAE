import React, { useState } from 'react';
import { authAPI } from '../api/axiosConfig';
import '../styles/Auth.css';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');

        try {
            const res = await authAPI.post('/auth/forgot-password', { email });

            setMessage(
                res.data.message ||
                'Instruksi reset password telah dikirim. Silakan cek email Anda.'
            );

        } catch (err) {
            setError(err.response?.data?.message || 'Gagal kirim email');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-box">

                <h1 className="auth-title">Forgot Password</h1>
                <p className="auth-subtitle">Masukkan email kamu</p>

                {message && <div className="success-message">{message}</div>}
                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="submit-btn">
                        Kirim Link Reset
                    </button>
                </form>

            </div>
        </div>
    );
};

export default ForgotPassword;  