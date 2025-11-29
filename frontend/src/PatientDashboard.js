import React, { useState, useEffect, useRef } from 'react';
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

function PatientDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [vitals, setVitals] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { type: 'bot', text: "Hello! I'm VitalCare AI, your healthcare assistant. How can I help you today?" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    fetchData();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const fetchData = async () => {
    try {
      const [vitalsRes, alertsRes, statsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/auth/vitals/latest/`),
        axios.get(`${API_BASE_URL}/api/auth/alerts/`),
        axios.get(`${API_BASE_URL}/api/auth/dashboard-stats/`)
      ]);
      setVitals(vitalsRes.data);
      setAlerts(alertsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const simulateVitals = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/simulate-vitals/`);
      fetchData();
    } catch (err) {
      console.error('Failed to simulate vitals:', err);
    }
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    setChatMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/chatbot/`, {
        message: userMessage
      });
      setChatMessages(prev => [...prev, { type: 'bot', text: response.data.response }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { 
        type: 'bot', 
        text: "I'm sorry, I couldn't process your request. Please try again." 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const getVitalStatus = (type, value) => {
    if (!value) return 'normal';
    switch (type) {
      case 'heart_rate':
        return value < 50 || value > 120 ? 'critical' : value < 60 || value > 100 ? 'warning' : 'normal';
      case 'spo2':
        return value < 90 ? 'critical' : value < 95 ? 'warning' : 'normal';
      case 'temperature':
        return value > 39 || value < 35 ? 'critical' : value > 38 || value < 36 ? 'warning' : 'normal';
      default:
        return 'normal';
    }
  };

  return (
    <div className="dashboard">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">+</div>
          <span className="logo-text">VitalCare</span>
        </div>
        <div className="header-user">
          <div className="user-info">
            <div className="user-name">{user.first_name || user.username}</div>
            <div className="user-role">{user.role}</div>
          </div>
          <button className="logout-btn" onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <main className="main-content">
        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            AI Assistant
          </button>
          <button 
            className={`tab ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            Alerts {alerts.length > 0 && `(${alerts.length})`}
          </button>
        </div>

        {activeTab === 'dashboard' && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Health Status</div>
                <div className={`stat-value ${vitals?.risk_level || 'normal'}`}>
                  {vitals?.risk_level ? vitals.risk_level.charAt(0).toUpperCase() + vitals.risk_level.slice(1) : 'No Data'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Vitals Recorded</div>
                <div className="stat-value">{stats?.vitals_count || 0}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Active Alerts</div>
                <div className={`stat-value ${stats?.alerts_count > 0 ? 'warning' : 'normal'}`}>
                  {stats?.alerts_count || 0}
                </div>
              </div>
            </div>

            {vitals ? (
              <div className="vitals-grid">
                <div className="vital-card">
                  <div className="vital-icon heart">❤️</div>
                  <div className="vital-label">Heart Rate</div>
                  <div className="vital-value">
                    {vitals.heart_rate}
                    <span className="vital-unit">BPM</span>
                  </div>
                  <span className={`vital-status ${getVitalStatus('heart_rate', vitals.heart_rate)}`}>
                    {getVitalStatus('heart_rate', vitals.heart_rate)}
                  </span>
                </div>

                <div className="vital-card">
                  <div className="vital-icon bp">🩸</div>
                  <div className="vital-label">Blood Pressure</div>
                  <div className="vital-value">
                    {vitals.blood_pressure_systolic}/{vitals.blood_pressure_diastolic}
                    <span className="vital-unit">mmHg</span>
                  </div>
                  <span className={`vital-status ${vitals.blood_pressure_systolic > 140 ? 'warning' : 'normal'}`}>
                    {vitals.blood_pressure_systolic > 140 ? 'elevated' : 'normal'}
                  </span>
                </div>

                <div className="vital-card">
                  <div className="vital-icon oxygen">💨</div>
                  <div className="vital-label">Oxygen Level</div>
                  <div className="vital-value">
                    {vitals.spo2}
                    <span className="vital-unit">%</span>
                  </div>
                  <span className={`vital-status ${getVitalStatus('spo2', vitals.spo2)}`}>
                    {getVitalStatus('spo2', vitals.spo2)}
                  </span>
                </div>

                <div className="vital-card">
                  <div className="vital-icon temp">🌡️</div>
                  <div className="vital-label">Temperature</div>
                  <div className="vital-value">
                    {vitals.temperature}
                    <span className="vital-unit">°C</span>
                  </div>
                  <span className={`vital-status ${getVitalStatus('temperature', vitals.temperature)}`}>
                    {getVitalStatus('temperature', vitals.temperature)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="no-data">
                  <p>No vital signs data available yet.</p>
                  <button className="btn btn-primary" onClick={simulateVitals}>
                    Generate Sample Data
                  </button>
                </div>
              </div>
            )}

            {vitals && (
              <div style={{ marginTop: '16px' }}>
                <button className="btn btn-secondary" onClick={simulateVitals}>
                  Simulate New Vitals
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'chat' && (
          <div className="card chatbot-container">
            <div className="chat-messages">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`chat-message ${msg.type}`}>
                  {msg.text}
                </div>
              ))}
              {chatLoading && (
                <div className="chat-message bot">
                  <em>Thinking...</em>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <form className="chat-input-container" onSubmit={sendChatMessage}>
              <input
                type="text"
                className="chat-input"
                placeholder="Ask about your health..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={chatLoading}
              />
              <button type="submit" className="btn btn-primary" disabled={chatLoading}>
                Send
              </button>
            </form>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Health Alerts</h3>
            </div>
            <div className="card-body">
              {alerts.length > 0 ? (
                <div className="alerts-list">
                  {alerts.map(alert => (
                    <div key={alert.id} className={`alert-item ${alert.alert_type}`}>
                      <div className="alert-content">
                        <div className="alert-message">{alert.message}</div>
                        <div className="alert-time">
                          {new Date(alert.created_at).toLocaleString()}
                        </div>
                      </div>
                      <span className={`risk-badge ${alert.alert_type}`}>
                        {alert.alert_type}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No alerts. Your vitals are looking good!</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default PatientDashboard;
