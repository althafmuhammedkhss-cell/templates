import React, { useState } from 'react';
import axios from 'axios';

const getApiBaseUrl = () => {
  if (window.location.hostname === 'localhost') {
    return 'http://localhost:8000';
  }
  const hostname = window.location.hostname;
  if (hostname.includes('.replit.dev') || hostname.includes('.repl.co')) {
    return `https://${hostname.replace(/-00-|-5000-/, '-8000-')}`;
  }
  return '';
};

const API_BASE_URL = getApiBaseUrl();

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let response;
      if (isRegister) {
        response = await axios.post(`${API_BASE_URL}/api/auth/register/`, {
          username,
          email,
          password,
          role
        });
      } else {
        response = await axios.post(`${API_BASE_URL}/api/auth/login/`, {
          username,
          password
        });
      }

      const { access, user } = response.data;
      localStorage.setItem('access_token', access);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      onLogin(user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-icon">+</div>
          <span className="logo-text">VitalCare</span>
        </div>
        
        <p className="login-subtitle">
          {isRegister ? 'Create your healthcare account' : 'Sign in to your health dashboard'}
        </p>

        <form onSubmit={handleSubmit}>
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label className="form-label">Account Type</label>
              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="caregiver">Caregiver</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Please wait...' : (isRegister ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div className="login-footer">
          {isRegister ? (
            <p>Already have an account? <span className="toggle-link" onClick={() => setIsRegister(false)}>Sign In</span></p>
          ) : (
            <p>Don't have an account? <span className="toggle-link" onClick={() => setIsRegister(true)}>Register</span></p>
          )}
          <p style={{ marginTop: '16px', fontSize: '12px', color: '#94A3B8' }}>
            Demo: patient/patient123 or doctor/doctor123
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
