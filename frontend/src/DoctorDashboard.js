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

function DoctorDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('patients');
  const [patients, setPatients] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientVitals, setPatientVitals] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [patientsRes, alertsRes, statsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/auth/patients/`),
        axios.get(`${API_BASE_URL}/api/auth/alerts/`),
        axios.get(`${API_BASE_URL}/api/auth/dashboard-stats/`)
      ]);
      setPatients(patientsRes.data);
      setAlerts(alertsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const selectPatient = async (patient) => {
    setSelectedPatient(patient);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/vitals/?patient_id=${patient.id}`);
      setPatientVitals(response.data);
    } catch (err) {
      console.error('Failed to fetch patient vitals:', err);
    }
  };

  const resolveAlert = async (alertId) => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/alerts/${alertId}/resolve/`);
      setAlerts(prev => prev.filter(a => a.id !== alertId));
    } catch (err) {
      console.error('Failed to resolve alert:', err);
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
            <div className="user-role">Doctor</div>
          </div>
          <button className="logout-btn" onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <main className="main-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Patients</div>
            <div className="stat-value">{stats?.total_patients || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Critical Alerts</div>
            <div className={`stat-value ${stats?.critical_alerts > 0 ? 'critical' : 'normal'}`}>
              {stats?.critical_alerts || 0}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Warning Alerts</div>
            <div className={`stat-value ${stats?.warning_alerts > 0 ? 'warning' : 'normal'}`}>
              {stats?.warning_alerts || 0}
            </div>
          </div>
        </div>

        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'patients' ? 'active' : ''}`}
            onClick={() => setActiveTab('patients')}
          >
            Patients
          </button>
          <button 
            className={`tab ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            Alerts {alerts.length > 0 && `(${alerts.length})`}
          </button>
        </div>

        {activeTab === 'patients' && (
          <div className="content-grid">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">All Patients</h3>
              </div>
              <div className="card-body">
                {patients.length > 0 ? (
                  <div className="patients-list">
                    {patients.map(patient => (
                      <div 
                        key={patient.id} 
                        className={`patient-card ${selectedPatient?.id === patient.id ? 'selected' : ''}`}
                        onClick={() => selectPatient(patient)}
                      >
                        <div className="patient-header">
                          <span className="patient-name">
                            {patient.first_name || patient.username} {patient.last_name || ''}
                          </span>
                          {patient.latest_vital && (
                            <span className={`risk-badge ${patient.latest_vital.risk_level}`}>
                              {patient.latest_vital.risk_level}
                            </span>
                          )}
                        </div>
                        {patient.latest_vital ? (
                          <div className="patient-vitals">
                            <span>❤️ {patient.latest_vital.heart_rate} BPM</span>
                            <span>🩸 {patient.latest_vital.blood_pressure}</span>
                            <span>💨 {patient.latest_vital.spo2}%</span>
                            <span>🌡️ {patient.latest_vital.temperature}°C</span>
                          </div>
                        ) : (
                          <div className="patient-vitals">
                            <span style={{ color: '#94A3B8' }}>No vitals recorded</span>
                          </div>
                        )}
                        {patient.unread_alerts > 0 && (
                          <div style={{ marginTop: '8px', fontSize: '12px', color: '#EF4444' }}>
                            {patient.unread_alerts} unresolved alert(s)
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>No patients found.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {selectedPatient ? `${selectedPatient.first_name || selectedPatient.username}'s History` : 'Patient Details'}
                </h3>
              </div>
              <div className="card-body">
                {selectedPatient ? (
                  patientVitals.length > 0 ? (
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      {patientVitals.slice(0, 10).map(vital => (
                        <div 
                          key={vital.id} 
                          style={{ 
                            padding: '12px', 
                            borderBottom: '1px solid #E2E8F0',
                            fontSize: '14px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span style={{ color: '#64748B' }}>
                              {new Date(vital.timestamp).toLocaleString()}
                            </span>
                            <span className={`risk-badge ${vital.risk_level}`}>
                              {vital.risk_level}
                            </span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                            <span>❤️ {vital.heart_rate} BPM</span>
                            <span>🩸 {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}</span>
                            <span>💨 {vital.spo2}%</span>
                            <span>🌡️ {vital.temperature}°C</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>No vitals history for this patient.</p>
                    </div>
                  )
                ) : (
                  <div className="empty-state">
                    <p>Select a patient to view their history.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Active Alerts</h3>
            </div>
            <div className="card-body">
              {alerts.length > 0 ? (
                <div className="alerts-list">
                  {alerts.map(alert => (
                    <div key={alert.id} className={`alert-item ${alert.alert_type}`}>
                      <div className="alert-content">
                        <div className="alert-patient">{alert.patient_name}</div>
                        <div className="alert-message">{alert.message}</div>
                        <div className="alert-time">
                          {new Date(alert.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span className={`risk-badge ${alert.alert_type}`}>
                          {alert.alert_type}
                        </span>
                        <button 
                          className="btn btn-small btn-secondary"
                          onClick={() => resolveAlert(alert.id)}
                        >
                          Resolve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No active alerts. All patients are doing well!</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default DoctorDashboard;
