import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api/axiosConfig';
import '../styles/ForgotPassword.css';

const ForgotPassword = () => {
    const navigate = useNavigate();

    // Step: 1 = email, 2 = OTP code, 3 = new password, 4 = success
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [code, setCode] = useState(['', '', '', '', '', '']);
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const codeInputs = useRef([]);

    // Countdown timer for resend
    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    // Auto-focus first OTP input when step 2
    useEffect(() => {
        if (step === 2 && codeInputs.current[0]) {
            codeInputs.current[0].focus();
        }
    }, [step]);

    // Step 1: Send email
    const handleSendCode = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            const res = await authAPI.post('/auth/forgot-password', { email });
            setMessage(res.data.message);
            setCountdown(900); // 15 minutes in seconds
            setStep(2);

            // For demo: auto-fill the code if returned by backend
            if (res.data.resetCode) {
                const codeStr = res.data.resetCode.toString();
                setCode(codeStr.split(''));
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal mengirim kode reset');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP code
    const handleVerifyCode = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        const codeString = code.join('');
        if (codeString.length !== 6) {
            setError('Masukkan kode 6 digit yang valid');
            setLoading(false);
            return;
        }

        try {
            const res = await authAPI.post('/auth/verify-reset-code', { 
                email, 
                code: codeString 
            });
            setResetToken(res.data.resetToken);
            setMessage(res.data.message);
            setStep(3);
        } catch (err) {
            setError(err.response?.data?.message || 'Kode tidak valid');
        } finally {
            setLoading(false);
        }
    };

    // Step 3: Reset password
    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (newPassword.length < 6) {
            setError('Password minimal 6 karakter');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Password tidak cocok!');
            return;
        }

        setLoading(true);

        try {
            const res = await authAPI.post('/auth/reset-password', { 
                resetToken, 
                newPassword 
            });
            setMessage(res.data.message);
            setStep(4);
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal reset password');
        } finally {
            setLoading(false);
        }
    };

    // Resend code
    const handleResendCode = async () => {
        if (countdown > 0) return;
        setError('');
        setLoading(true);

        try {
            const res = await authAPI.post('/auth/forgot-password', { email });
            setMessage('Kode baru telah dikirim!');
            setCountdown(900);
            if (res.data.resetCode) {
                const codeStr = res.data.resetCode.toString();
                setCode(codeStr.split(''));
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal mengirim ulang kode');
        } finally {
            setLoading(false);
        }
    };

    // OTP input handlers
    const handleCodeChange = (index, value) => {
        if (value.length > 1) {
            // Handle paste
            const pastedCode = value.slice(0, 6).split('');
            const newCode = [...code];
            pastedCode.forEach((char, i) => {
                if (index + i < 6) newCode[index + i] = char;
            });
            setCode(newCode);
            const nextIndex = Math.min(index + pastedCode.length, 5);
            codeInputs.current[nextIndex]?.focus();
            return;
        }

        const newCode = [...code];
        newCode[index] = value;
        setCode(newCode);

        // Auto-focus next input
        if (value && index < 5) {
            codeInputs.current[index + 1]?.focus();
        }
    };

    const handleCodeKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !code[index] && index > 0) {
            codeInputs.current[index - 1]?.focus();
        }
    };

    const formatTime = (seconds) => {
        const min = Math.floor(seconds / 60);
        const sec = seconds % 60;
        return `${min}:${sec.toString().padStart(2, '0')}`;
    };

    return (
        <div className="forgot-container">
            <div className="forgot-card">

                {/* Back to login link */}
                <Link to="/login" className="forgot-back-link">
                    ← Kembali ke Login
                </Link>

                {/* Step indicator */}
                <div className="forgot-steps">
                    {[1, 2, 3].map((s) => (
                        <div key={s} className="forgot-step-wrapper">
                            <div className={`forgot-step-dot ${step >= s ? 'active' : ''} ${step > s ? 'completed' : ''}`}>
                                {step > s ? '✓' : s}
                            </div>
                            {s < 3 && <div className={`forgot-step-line ${step > s ? 'active' : ''}`} />}
                        </div>
                    ))}
                </div>

                {/* Step labels */}
                <div className="forgot-step-labels">
                    <span className={step >= 1 ? 'active' : ''}>Email</span>
                    <span className={step >= 2 ? 'active' : ''}>Verifikasi</span>
                    <span className={step >= 3 ? 'active' : ''}>Password Baru</span>
                </div>

                {/* Messages */}
                {error && (
                    <div className="forgot-error">
                        <span className="forgot-error-icon">⚠</span>
                        {error}
                    </div>
                )}
                {message && step !== 4 && (
                    <div className="forgot-success-msg">
                        <span className="forgot-success-icon">✓</span>
                        {message}
                    </div>
                )}

                {/* ========== STEP 1: Enter Email ========== */}
                {step === 1 && (
                    <div className="forgot-step-content">
                        <div className="forgot-icon-circle">
                            <span>🔒</span>
                        </div>
                        <h1 className="forgot-title">Lupa Password?</h1>
                        <p className="forgot-subtitle">
                            Masukkan email yang terdaftar dan kami akan mengirimkan kode verifikasi.
                        </p>

                        <form onSubmit={handleSendCode}>
                            <div className="forgot-input-group">
                                <label>Email</label>
                                <div className="forgot-input-wrapper">
                                    <span className="forgot-input-icon">✉</span>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="contoh@email.com"
                                        required
                                    />
                                </div>
                            </div>

                            <button type="submit" className="forgot-btn" disabled={loading}>
                                {loading ? (
                                    <span className="forgot-spinner" />
                                ) : (
                                    'Kirim Kode Verifikasi'
                                )}
                            </button>
                        </form>
                    </div>
                )}

                {/* ========== STEP 2: Enter OTP Code ========== */}
                {step === 2 && (
                    <div className="forgot-step-content">
                        <div className="forgot-icon-circle">
                            <span>📧</span>
                        </div>
                        <h1 className="forgot-title">Masukkan Kode</h1>
                        <p className="forgot-subtitle">
                            Kode 6 digit telah dikirim ke <strong>{email}</strong>
                        </p>

                        <form onSubmit={handleVerifyCode}>
                            <div className="forgot-otp-container">
                                {code.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={el => codeInputs.current[index] = el}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        className="forgot-otp-input"
                                        value={digit}
                                        onChange={(e) => handleCodeChange(index, e.target.value.replace(/\D/g, ''))}
                                        onKeyDown={(e) => handleCodeKeyDown(index, e)}
                                    />
                                ))}
                            </div>

                            {countdown > 0 && (
                                <p className="forgot-timer">
                                    Kode berlaku dalam <strong>{formatTime(countdown)}</strong>
                                </p>
                            )}

                            <button type="submit" className="forgot-btn" disabled={loading}>
                                {loading ? (
                                    <span className="forgot-spinner" />
                                ) : (
                                    'Verifikasi Kode'
                                )}
                            </button>

                            <button
                                type="button"
                                className="forgot-resend-btn"
                                onClick={handleResendCode}
                                disabled={countdown > 0 || loading}
                            >
                                {countdown > 0 
                                    ? `Kirim ulang dalam ${formatTime(countdown)}`
                                    : 'Kirim Ulang Kode'
                                }
                            </button>
                        </form>
                    </div>
                )}

                {/* ========== STEP 3: New Password ========== */}
                {step === 3 && (
                    <div className="forgot-step-content">
                        <div className="forgot-icon-circle">
                            <span>🔑</span>
                        </div>
                        <h1 className="forgot-title">Password Baru</h1>
                        <p className="forgot-subtitle">
                            Buat password baru untuk akun Anda. Minimal 6 karakter.
                        </p>

                        <form onSubmit={handleResetPassword}>
                            <div className="forgot-input-group">
                                <label>Password Baru</label>
                                <div className="forgot-input-wrapper">
                                    <span className="forgot-input-icon">🔒</span>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="Minimal 6 karakter"
                                        required
                                        minLength={6}
                                    />
                                    <button
                                        type="button"
                                        className="forgot-toggle-pw"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? '🙈' : '👁'}
                                    </button>
                                </div>
                            </div>

                            <div className="forgot-input-group">
                                <label>Konfirmasi Password</label>
                                <div className="forgot-input-wrapper">
                                    <span className="forgot-input-icon">🔒</span>
                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Ketik ulang password"
                                        required
                                        minLength={6}
                                    />
                                    <button
                                        type="button"
                                        className="forgot-toggle-pw"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        {showConfirmPassword ? '🙈' : '👁'}
                                    </button>
                                </div>
                            </div>

                            {/* Password strength indicator */}
                            {newPassword && (
                                <div className="forgot-pw-strength">
                                    <div className="forgot-pw-bar">
                                        <div
                                            className={`forgot-pw-fill ${
                                                newPassword.length < 6 ? 'weak' :
                                                newPassword.length < 10 ? 'medium' : 'strong'
                                            }`}
                                            style={{
                                                width: newPassword.length < 6 ? '33%' :
                                                       newPassword.length < 10 ? '66%' : '100%'
                                            }}
                                        />
                                    </div>
                                    <span className={`forgot-pw-label ${
                                        newPassword.length < 6 ? 'weak' :
                                        newPassword.length < 10 ? 'medium' : 'strong'
                                    }`}>
                                        {newPassword.length < 6 ? 'Lemah' :
                                         newPassword.length < 10 ? 'Sedang' : 'Kuat'}
                                    </span>
                                </div>
                            )}

                            <button type="submit" className="forgot-btn" disabled={loading}>
                                {loading ? (
                                    <span className="forgot-spinner" />
                                ) : (
                                    'Reset Password'
                                )}
                            </button>
                        </form>
                    </div>
                )}

                {/* ========== STEP 4: Success ========== */}
                {step === 4 && (
                    <div className="forgot-step-content forgot-success-state">
                        <div className="forgot-success-circle">
                            <span>✓</span>
                        </div>
                        <h1 className="forgot-title">Berhasil!</h1>
                        <p className="forgot-subtitle">
                            Password Anda telah berhasil direset. Silakan login dengan password baru.
                        </p>
                        <button
                            className="forgot-btn"
                            onClick={() => navigate('/login')}
                        >
                            Login Sekarang
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};

export default ForgotPassword;