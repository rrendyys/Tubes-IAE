import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api/axiosConfig';
import '../styles/Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 🔥 FIX: SESUAIKAN DENGAN API POSTMAN
      const payload = {
        nama: formData.name,
        email: formData.email,
        password: formData.password,
        role: "user",
        no_hp: formData.phone,
        alamat: formData.address
      };

      console.log("DATA DIKIRIM:", payload); // debug

      await authAPI.post('/auth/register', payload);

      // redirect ke login kalau sukses
      navigate('/login');

    } catch (err) {
      console.log("ERROR BACKEND:", err.response?.data);
      setError(err.response?.data?.message || 'Register gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">

        <h1 className="auth-title register-title">Daftar Akun</h1>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nama Lengkap</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="masukkan nama lengkap"
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="masukkan email"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="masukkan password"
            />
          </div>

          <div className="form-group">
            <label>Nomor HP</label>
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
              placeholder="masukkan nomor hp"
            />
          </div>

          <div className="form-group">
            <label>Alamat</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              placeholder="masukkan alamat lengkap"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="submit-btn register-btn"
          >
            {loading ? 'Mendaftarkan...' : 'Daftar'}
          </button>
        </form>

        <p className="auth-link">
          Sudah punya akun? <Link to="/login">Login di sini</Link>
        </p>

      </div>
    </div>
  );
};

export default Register;