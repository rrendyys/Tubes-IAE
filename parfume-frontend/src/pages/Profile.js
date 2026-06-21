import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/Profile.css';

// Simple mock profile edit page – updates user info stored in localStorage.
const Profile = () => {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user')) || {};
  const [name, setName] = useState(storedUser.name || '');
  const [email, setEmail] = useState(storedUser.email || '');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    if (!name || !email) {
      setError('Both name and email are required.');
      return;
    }
    const updatedUser = { ...storedUser, name, email };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setSuccess('Profile updated successfully!');
    setError('');
    // Optionally navigate elsewhere after a short delay.
    setTimeout(() => navigate('/'), 1500);
  };

  // If user is not logged in, redirect to login.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
    }
  }, [navigate]);

  return (
    <div className="profile-page">
      <Link to="/" className="back-link" style={{ position: 'absolute', top: '2rem', left: '2rem', color: 'var(--deep-black)', textDecoration: 'none', fontWeight: 500 }}>← Back</Link>
      <div className="profile-container">
        <h1 className="profile-title">Edit Profile</h1>
        <form className="profile-form" onSubmit={handleSave}>
          <div className="form-group">
            <label>Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          <button type="submit" className="save-btn">Save Changes</button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
