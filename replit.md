# VitalCare - Digital Healthcare Platform

## Overview
VitalCare is a minimal healthcare platform with user authentication. It provides a foundation for building a comprehensive digital healthcare solution with remote patient monitoring capabilities.

## Technology Stack
- **Frontend**: React 18 with professional healthcare UI
- **Backend**: Django 5 with Django REST Framework
- **Authentication**: JWT (JSON Web Tokens) via SimpleJWT
- **Database**: SQLite (development)

## Project Structure
```
├── backend/
│   ├── app/           # Main Django app with views and URLs
│   ├── backend/       # Django settings and configuration
│   ├── manage.py      # Django management script
│   └── db.sqlite3     # SQLite database
├── frontend/
│   ├── public/        # Static HTML and assets
│   ├── src/           # React components
│   └── package.json   # Node.js dependencies
```

## Key Features
- Professional healthcare-themed login interface
- JWT-based authentication
- User profile display after login
- CORS configured for development

## Color Palette
- Primary: Teal (#0F766E) - Professional healthcare color
- Accent: Light Teal (#14B8A6)
- Background: Gradient from light teal to neutral
- Text: Slate tones for readability

## Running the Application

### Backend (Port 8000)
The Django backend runs with Gunicorn and handles API requests.

### Frontend (Port 5000)
The React frontend connects to the backend API.

## Demo Credentials
- Username: demo
- Password: demo123

## API Endpoints
- `POST /api/auth/login/` - User login (returns JWT tokens)
- `GET /api/auth/profile/` - Get authenticated user profile
- `POST /api/token/` - Obtain JWT token pair
- `POST /api/token/refresh/` - Refresh JWT access token

## Recent Changes
- Converted from template to VitalCare healthcare platform
- Added professional teal healthcare color palette
- Configured for Replit environment (CORS, ports)
- Created demo user for testing
