from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import random

class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('patient', 'Patient'),
        ('doctor', 'Doctor'),
        ('caregiver', 'Caregiver'),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='patient')
    phone = models.CharField(max_length=20, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    emergency_contact = models.CharField(max_length=100, blank=True)
    emergency_phone = models.CharField(max_length=20, blank=True)
    medical_conditions = models.TextField(blank=True)
    assigned_doctor = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='patients', limit_choices_to={'profile__role': 'doctor'}
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"

class VitalSign(models.Model):
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='vitals')
    timestamp = models.DateTimeField(default=timezone.now)
    heart_rate = models.IntegerField(help_text="BPM")
    blood_pressure_systolic = models.IntegerField(help_text="mmHg")
    blood_pressure_diastolic = models.IntegerField(help_text="mmHg")
    spo2 = models.IntegerField(help_text="Oxygen saturation %")
    temperature = models.FloatField(help_text="Celsius")
    
    class Meta:
        ordering = ['-timestamp']
    
    def __str__(self):
        return f"{self.patient.username} - {self.timestamp}"
    
    @property
    def risk_level(self):
        risks = []
        if self.heart_rate < 50 or self.heart_rate > 120:
            risks.append('heart_rate')
        if self.blood_pressure_systolic > 140 or self.blood_pressure_diastolic > 90:
            risks.append('blood_pressure')
        if self.blood_pressure_systolic < 90 or self.blood_pressure_diastolic < 60:
            risks.append('low_blood_pressure')
        if self.spo2 < 92:
            risks.append('low_oxygen')
        if self.temperature > 38 or self.temperature < 35:
            risks.append('temperature')
        
        if len(risks) >= 2:
            return 'critical'
        elif len(risks) == 1:
            return 'warning'
        return 'normal'

class Alert(models.Model):
    ALERT_TYPES = [
        ('critical', 'Critical'),
        ('warning', 'Warning'),
        ('info', 'Information'),
    ]
    
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='alerts')
    vital_sign = models.ForeignKey(VitalSign, on_delete=models.CASCADE, null=True, blank=True)
    alert_type = models.CharField(max_length=20, choices=ALERT_TYPES)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.alert_type}: {self.patient.username}"

class ChatMessage(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_messages')
    message = models.TextField()
    response = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
