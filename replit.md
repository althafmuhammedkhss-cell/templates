# VitalCare - Digital Healthcare Platform

## Overview
VitalCare is a comprehensive digital healthcare platform that remotely monitors patients' vital signs, provides AI-powered health guidance, and enables doctor-patient interaction. The system features role-based access for patients, doctors, and caregivers.

## Technology Stack
- **Frontend**: React 18 with professional healthcare UI
- **Backend**: Django 5 with Django REST Framework
- **Authentication**: JWT (JSON Web Tokens) via SimpleJWT
- **AI Chatbot**: OpenAI GPT integration with fallback responses
- **Database**: SQLite (development)

## Project Structure
```
├── backend/
│   ├── app/
│   │   ├── models.py      # UserProfile, VitalSign, Alert, ChatMessage
│   │   ├── views.py       # API endpoints
│   │   └── urls.py        # URL routing
│   ├── backend/           # Django settings
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── App.js              # Main app with routing
│   │   ├── Login.js            # Login/Register component
│   │   ├── PatientDashboard.js # Patient view with vitals, chatbot
│   │   ├── DoctorDashboard.js  # Doctor view with patient monitoring
│   │   └── index.css           # Professional healthcare styles
│   └── public/
```

## Key Features (From PRD)

### Implemented Features
1. **Role-based Authentication** - Patients, doctors, and caregivers with different views
2. **Vital Signs Monitoring** - Heart rate, BP, SpO2, temperature tracking
3. **AI Health Chatbot** - Symptom assessment, health guidance, triage support
4. **Emergency Alerts** - Automatic alerts for abnormal vital signs
5. **Doctor Dashboard** - View all patients, their vitals, and alerts
6. **Risk Detection** - Automatic classification of vital signs (normal/warning/critical)

### Data Models
- **UserProfile**: Role (patient/doctor/caregiver), contact info, medical conditions
- **VitalSign**: Heart rate, BP, SpO2, temperature with risk assessment
- **Alert**: Critical/warning notifications for abnormal readings
- **ChatMessage**: AI chatbot conversation history

## Color Palette
- Primary: Teal (#0F766E) - Professional healthcare color
- Accent: Light Teal (#14B8A6)
- Success: Green (#22C55E)
- Warning: Amber (#F59E0B)
- Critical: Red (#EF4444)

## API Endpoints
- `POST /api/auth/login/` - User login
- `POST /api/auth/register/` - User registration
- `GET /api/auth/profile/` - Get user profile
- `GET/POST /api/auth/vitals/` - Get/add vital signs
- `GET /api/auth/vitals/latest/` - Get latest vitals
- `GET /api/auth/alerts/` - Get health alerts
- `POST /api/auth/alerts/<id>/resolve/` - Resolve an alert
- `GET /api/auth/patients/` - Get all patients (doctors only)
- `POST /api/auth/chatbot/` - AI chatbot interaction
- `POST /api/auth/simulate-vitals/` - Generate sample vital data
- `GET /api/auth/dashboard-stats/` - Get dashboard statistics

## Demo Credentials
- **Patient**: username: `patient`, password: `patient123`
- **Doctor**: username: `doctor`, password: `doctor123`

## Running the Application
- Backend runs on port 8000 with Gunicorn
- Frontend runs on port 5000 with React development server

## Environment Variables
- `OPENAI_API_KEY` - Required for AI chatbot (falls back to rule-based responses if not set)

## Recent Changes
- Implemented full PRD features including vital signs monitoring
- Added AI chatbot with OpenAI integration and fallback responses
- Created role-based dashboards for patients and doctors
- Implemented emergency alert system with risk detection
- Professional healthcare UI with teal color palette
