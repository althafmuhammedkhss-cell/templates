from django.urls import path
from .views import (
    login_view, register_view, profile_view,
    vitals_view, latest_vitals_view, alerts_view, resolve_alert_view,
    patients_view, chatbot_view, chat_history_view,
    simulate_vitals_view, dashboard_stats_view
)

urlpatterns = [
    path('login/', login_view, name='login'),
    path('register/', register_view, name='register'),
    path('profile/', profile_view, name='profile'),
    path('vitals/', vitals_view, name='vitals'),
    path('vitals/latest/', latest_vitals_view, name='latest_vitals'),
    path('alerts/', alerts_view, name='alerts'),
    path('alerts/<int:alert_id>/resolve/', resolve_alert_view, name='resolve_alert'),
    path('patients/', patients_view, name='patients'),
    path('chatbot/', chatbot_view, name='chatbot'),
    path('chat-history/', chat_history_view, name='chat_history'),
    path('simulate-vitals/', simulate_vitals_view, name='simulate_vitals'),
    path('dashboard-stats/', dashboard_stats_view, name='dashboard_stats'),
]
