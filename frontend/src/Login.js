import React, { useState, useEffect } from 'react';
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

const styles = {
  container: {
    width: '100%',
    maxWidth: '440px',
    padding: '24px',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
    padding: '40px',
    border: '1px solid #E2E8F0',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '32px',
    gap: '12px',
  },
  logoIcon: {
    width: '48px',
    height: '48px',
    backgroundColor: '#0F766E',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#FFFFFF',
    fontSize: '24px',
  },
  logoText: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#0F766E',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: '15px',
    marginBottom: '32px',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: '500',
    color: '#334155',
    fontSize: '14px',
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '10px',
    border: '1.5px solid #E2E8F0',
    fontSize: '15px',
    transition: 'all 0.2s ease',
    outline: 'none',
    backgroundColor: '#F8FAFC',
    boxSizing: 'border-box',
  },
  inputFocus: {
    borderColor: '#0F766E',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 0 0 3px rgba(15, 118, 110, 0.1)',
  },
  button: {
    width: '100%',
    padding: '14px 24px',
    backgroundColor: '#0F766E',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    marginTop: '8px',
  },
  buttonHover: {
    backgroundColor: '#0D9488',
    transform: 'translateY(-1px)',
    boxShadow: '0 4px 12px rgba(15, 118, 110, 0.3)',
  },
  error: {
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    padding: '12px 16px',
    borderRadius: '10px',
    marginBottom: '20px',
    fontSize: '14px',
    border: '1px solid #FECACA',
  },
  profileCard: {
    textAlign: 'center',
    padding: '20px 0',
  },
  avatar: {
    width: '80px',
    height: '80px',
    backgroundColor: '#CCFBF1',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
    fontSize: '32px',
    color: '#0F766E',
    fontWeight: '600',
  },
  welcomeText: {
    fontSize: '22px',
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: '8px',
  },
  emailText: {
    color: '#64748B',
    fontSize: '14px',
    marginBottom: '24px',
  },
  logoutButton: {
    padding: '12px 24px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  footer: {
    textAlign: 'center',
    marginTop: '24px',
    color: '#94A3B8',
    fontSize: '13px',
  },
};

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [buttonHover, setButtonHover] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      axios.get(`${API_BASE_URL}/api/auth/profile/`)
        .then((r) => setProfile(r.data))
        .catch(() => {
          localStorage.removeItem('access_token');
        });
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login/`, { username, password });
      const { access } = response.data;
      localStorage.setItem('access_token', access);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      const profileResp = await axios.get(`${API_BASE_URL}/api/auth/profile/`);
      setProfile(profileResp.data);
    } catch (err) {
      setError('Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    delete axios.defaults.headers.common['Authorization'];
    setProfile(null);
    setUsername('');
    setPassword('');
  };

  const getInputStyle = (fieldName) => ({
    ...styles.input,
    ...(focusedField === fieldName ? styles.inputFocus : {}),
  });

  const getButtonStyle = () => ({
    ...styles.button,
    ...(buttonHover ? styles.buttonHover : {}),
    opacity: loading ? 0.7 : 1,
  });

  if (profile) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}>+</div>
            <span style={styles.logoText}>VitalCare</span>
          </div>
          <div style={styles.profileCard}>
            <div style={styles.avatar}>
              {profile.username.charAt(0).toUpperCase()}
            </div>
            <h2 style={styles.welcomeText}>Welcome, {profile.username}</h2>
            <p style={styles.emailText}>{profile.email || 'No email provided'}</p>
            <button 
              onClick={handleLogout} 
              style={styles.logoutButton}
              onMouseOver={(e) => e.target.style.backgroundColor = '#E2E8F0'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#F1F5F9'}
            >
              Sign Out
            </button>
          </div>
          <div style={styles.footer}>
            Secure Healthcare Portal
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>+</div>
          <span style={styles.logoText}>VitalCare</span>
        </div>
        <p style={styles.subtitle}>Sign in to access your health dashboard</p>
        
        <form onSubmit={handleSubmit}>
          {error && <div style={styles.error}>{error}</div>}
          
          <div style={styles.formGroup}>
            <label style={styles.label}>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onFocus={() => setFocusedField('username')}
              onBlur={() => setFocusedField(null)}
              required
              style={getInputStyle('username')}
              placeholder="Enter your username"
            />
          </div>
          
          <div style={styles.formGroup}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              required
              style={getInputStyle('password')}
              placeholder="Enter your password"
            />
          </div>
          
          <button 
            type="submit" 
            style={getButtonStyle()}
            onMouseOver={() => setButtonHover(true)}
            onMouseOut={() => setButtonHover(false)}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        <div style={styles.footer}>
          Secure Healthcare Portal
        </div>
      </div>
    </div>
  );
}

export default Login;
