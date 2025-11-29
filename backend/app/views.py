import os
import json
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Avg
from django.utils import timezone
from datetime import timedelta
import random

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile, VitalSign, Alert, ChatMessage

try:
    from openai import OpenAI
    OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY")
    openai_client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None
except ImportError:
    openai_client = None


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(request, username=username, password=password)
    if user is not None:
        refresh = RefreshToken.for_user(user)
        profile, _ = UserProfile.objects.get_or_create(user=user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': profile.role,
                'first_name': user.first_name,
                'last_name': user.last_name,
            }
        })
    return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    username = request.data.get('username')
    email = request.data.get('email')
    password = request.data.get('password')
    role = request.data.get('role', 'patient')
    
    if User.objects.filter(username=username).exists():
        return Response({'detail': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)
    
    user = User.objects.create_user(username=username, email=email, password=password)
    UserProfile.objects.create(user=user, role=role)
    
    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': role,
        }
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'role': profile.role,
        'phone': profile.phone,
        'emergency_contact': profile.emergency_contact,
        'emergency_phone': profile.emergency_phone,
        'medical_conditions': profile.medical_conditions,
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def vitals_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    
    if request.method == 'GET':
        patient_id = request.query_params.get('patient_id')
        
        if profile.role == 'doctor' and patient_id:
            vitals = VitalSign.objects.filter(patient_id=patient_id)[:50]
        else:
            vitals = VitalSign.objects.filter(patient=user)[:50]
        
        return Response([{
            'id': v.id,
            'timestamp': v.timestamp.isoformat(),
            'heart_rate': v.heart_rate,
            'blood_pressure_systolic': v.blood_pressure_systolic,
            'blood_pressure_diastolic': v.blood_pressure_diastolic,
            'spo2': v.spo2,
            'temperature': v.temperature,
            'risk_level': v.risk_level,
        } for v in vitals])
    
    elif request.method == 'POST':
        vital = VitalSign.objects.create(
            patient=user,
            heart_rate=request.data.get('heart_rate'),
            blood_pressure_systolic=request.data.get('blood_pressure_systolic'),
            blood_pressure_diastolic=request.data.get('blood_pressure_diastolic'),
            spo2=request.data.get('spo2'),
            temperature=request.data.get('temperature'),
        )
        
        if vital.risk_level in ['critical', 'warning']:
            Alert.objects.create(
                patient=user,
                vital_sign=vital,
                alert_type=vital.risk_level,
                message=f"Abnormal vital signs detected: {vital.risk_level.upper()}"
            )
        
        return Response({
            'id': vital.id,
            'risk_level': vital.risk_level,
        }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def latest_vitals_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    patient_id = request.query_params.get('patient_id')
    
    if profile.role == 'doctor' and patient_id:
        vital = VitalSign.objects.filter(patient_id=patient_id).first()
    else:
        vital = VitalSign.objects.filter(patient=user).first()
    
    if not vital:
        return Response(None)
    
    return Response({
        'id': vital.id,
        'timestamp': vital.timestamp.isoformat(),
        'heart_rate': vital.heart_rate,
        'blood_pressure_systolic': vital.blood_pressure_systolic,
        'blood_pressure_diastolic': vital.blood_pressure_diastolic,
        'spo2': vital.spo2,
        'temperature': vital.temperature,
        'risk_level': vital.risk_level,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def alerts_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    
    if profile.role == 'doctor':
        patient_ids = User.objects.filter(profile__assigned_doctor=user).values_list('id', flat=True)
        alerts = Alert.objects.filter(patient_id__in=patient_ids, is_resolved=False)[:20]
    else:
        alerts = Alert.objects.filter(patient=user)[:20]
    
    return Response([{
        'id': a.id,
        'patient_id': a.patient.id,
        'patient_name': a.patient.username,
        'alert_type': a.alert_type,
        'message': a.message,
        'is_read': a.is_read,
        'is_resolved': a.is_resolved,
        'created_at': a.created_at.isoformat(),
    } for a in alerts])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def resolve_alert_view(request, alert_id):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    
    try:
        alert = Alert.objects.get(id=alert_id)
        
        is_owner = alert.patient == user
        is_doctor = profile.role == 'doctor'
        
        if not (is_owner or is_doctor):
            return Response({'detail': 'Not authorized to resolve this alert'}, status=status.HTTP_403_FORBIDDEN)
        
        alert.is_resolved = True
        alert.save()
        return Response({'status': 'resolved'})
    except Alert.DoesNotExist:
        return Response({'detail': 'Alert not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def patients_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    
    if profile.role != 'doctor':
        return Response({'detail': 'Only doctors can access patients'}, status=status.HTTP_403_FORBIDDEN)
    
    if request.method == 'POST':
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password', 'patient123')
        first_name = request.data.get('first_name', '')
        last_name = request.data.get('last_name', '')
        phone = request.data.get('phone', '')
        medical_conditions = request.data.get('medical_conditions', '')
        
        if not username or not email:
            return Response({'detail': 'Username and email are required'}, status=status.HTTP_400_BAD_REQUEST)
        
        if User.objects.filter(username=username).exists():
            return Response({'detail': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)
        
        new_patient = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name
        )
        UserProfile.objects.create(
            user=new_patient,
            role='patient',
            phone=phone,
            medical_conditions=medical_conditions,
            assigned_doctor=user
        )
        
        return Response({
            'id': new_patient.id,
            'username': new_patient.username,
            'email': new_patient.email,
            'first_name': new_patient.first_name,
            'last_name': new_patient.last_name,
        }, status=status.HTTP_201_CREATED)
    
    patients = User.objects.filter(profile__role='patient')
    
    result = []
    for patient in patients:
        latest_vital = VitalSign.objects.filter(patient=patient).first()
        unread_alerts = Alert.objects.filter(patient=patient, is_resolved=False).count()
        
        result.append({
            'id': patient.id,
            'username': patient.username,
            'email': patient.email,
            'first_name': patient.first_name,
            'last_name': patient.last_name,
            'latest_vital': {
                'heart_rate': latest_vital.heart_rate if latest_vital else None,
                'blood_pressure': f"{latest_vital.blood_pressure_systolic}/{latest_vital.blood_pressure_diastolic}" if latest_vital else None,
                'spo2': latest_vital.spo2 if latest_vital else None,
                'temperature': latest_vital.temperature if latest_vital else None,
                'risk_level': latest_vital.risk_level if latest_vital else 'unknown',
                'timestamp': latest_vital.timestamp.isoformat() if latest_vital else None,
            } if latest_vital else None,
            'unread_alerts': unread_alerts,
        })
    
    return Response(result)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def chatbot_view(request):
    user = request.user
    message = request.data.get('message', '')
    
    if not message:
        return Response({'detail': 'Message is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    latest_vital = VitalSign.objects.filter(patient=user).first()
    vital_context = ""
    if latest_vital:
        vital_context = f"""
Current patient vitals:
- Heart Rate: {latest_vital.heart_rate} BPM
- Blood Pressure: {latest_vital.blood_pressure_systolic}/{latest_vital.blood_pressure_diastolic} mmHg
- SpO2: {latest_vital.spo2}%
- Temperature: {latest_vital.temperature}°C
- Risk Level: {latest_vital.risk_level}
"""
    
    system_prompt = f"""You are VitalCare AI, a healthcare assistant chatbot. You help patients understand their health, provide symptom triage guidance, and offer wellness advice.

{vital_context}

Important guidelines:
1. Always recommend consulting a doctor for serious symptoms
2. Provide clear, empathetic responses
3. If symptoms suggest emergency, strongly advise calling emergency services
4. Base your advice on the patient's current vital signs when available
5. Keep responses concise but informative
6. Never diagnose conditions - only provide general guidance"""

    if openai_client:
        try:
            # the newest OpenAI model is "gpt-5" which was released August 7, 2025.
            # do not change this unless explicitly requested by the user
            response = openai_client.chat.completions.create(
                model="gpt-5",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": message}
                ],
                max_completion_tokens=500
            )
            ai_response = response.choices[0].message.content
        except Exception as e:
            ai_response = f"I'm experiencing technical difficulties. Please try again later or contact your healthcare provider directly if this is urgent."
    else:
        ai_response = get_fallback_response(message, latest_vital)
    
    ChatMessage.objects.create(user=user, message=message, response=ai_response)
    
    return Response({
        'message': message,
        'response': ai_response,
    })


def get_fallback_response(message, vital):
    message_lower = message.lower()
    
    if any(word in message_lower for word in ['emergency', 'chest pain', 'cant breathe', "can't breathe", 'stroke', 'heart attack']):
        return "This sounds like a medical emergency. Please call emergency services (911) immediately or have someone take you to the nearest emergency room. Do not delay seeking help."
    
    if any(word in message_lower for word in ['headache', 'head pain']):
        return "Headaches can have many causes including stress, dehydration, or tension. Try resting in a dark room, staying hydrated, and taking over-the-counter pain relief if appropriate. If your headache is severe, sudden, or accompanied by other symptoms like vision changes or confusion, please seek immediate medical attention."
    
    if any(word in message_lower for word in ['fever', 'temperature', 'hot']):
        response = "Fever is often a sign your body is fighting an infection. Stay hydrated, rest, and monitor your temperature."
        if vital and vital.temperature > 38:
            response += f" Your current temperature is {vital.temperature}°C which is elevated. If it persists over 39°C or lasts more than 3 days, please consult your doctor."
        return response
    
    if any(word in message_lower for word in ['blood pressure', 'bp', 'hypertension']):
        response = "Blood pressure monitoring is important for heart health. Normal blood pressure is typically around 120/80 mmHg."
        if vital:
            response += f" Your latest reading is {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic} mmHg."
            if vital.blood_pressure_systolic > 140:
                response += " This reading is elevated. Please consult your doctor about managing your blood pressure."
        return response
    
    if any(word in message_lower for word in ['heart rate', 'pulse', 'heartbeat']):
        response = "A normal resting heart rate is typically between 60-100 BPM."
        if vital:
            response += f" Your current heart rate is {vital.heart_rate} BPM."
            if vital.heart_rate > 100:
                response += " This is slightly elevated. If you're experiencing palpitations or shortness of breath, please consult your doctor."
        return response
    
    if any(word in message_lower for word in ['oxygen', 'spo2', 'breathing', 'breath']):
        response = "Healthy oxygen saturation (SpO2) levels are typically 95-100%."
        if vital:
            response += f" Your current SpO2 is {vital.spo2}%."
            if vital.spo2 < 92:
                response += " This is below normal. Please seek medical attention if you're having difficulty breathing."
        return response
    
    if any(word in message_lower for word in ['hello', 'hi', 'hey']):
        return "Hello! I'm VitalCare AI, your healthcare assistant. I can help you understand your vital signs, provide symptom guidance, and offer wellness advice. How can I help you today?"
    
    return "I'm here to help with your health questions. You can ask me about your vital signs, symptoms you're experiencing, or general wellness advice. For specific medical concerns, I always recommend consulting with your healthcare provider."


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def chat_history_view(request):
    user = request.user
    messages = ChatMessage.objects.filter(user=user)[:20]
    
    return Response([{
        'id': m.id,
        'message': m.message,
        'response': m.response,
        'created_at': m.created_at.isoformat(),
    } for m in messages])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def simulate_vitals_view(request):
    user = request.user
    
    base_hr = random.randint(65, 85)
    base_sys = random.randint(110, 130)
    base_dia = random.randint(70, 85)
    base_spo2 = random.randint(96, 99)
    base_temp = round(random.uniform(36.2, 37.0), 1)
    
    now = timezone.now()
    for i in range(24):
        timestamp = now - timedelta(hours=i)
        VitalSign.objects.create(
            patient=user,
            timestamp=timestamp,
            heart_rate=base_hr + random.randint(-10, 10),
            blood_pressure_systolic=base_sys + random.randint(-10, 10),
            blood_pressure_diastolic=base_dia + random.randint(-5, 5),
            spo2=min(100, base_spo2 + random.randint(-2, 2)),
            temperature=round(base_temp + random.uniform(-0.3, 0.3), 1),
        )
    
    return Response({'status': 'Simulated 24 hours of vital signs data'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    
    if profile.role == 'doctor':
        total_patients = User.objects.filter(profile__role='patient').count()
        critical_alerts = Alert.objects.filter(alert_type='critical', is_resolved=False).count()
        warning_alerts = Alert.objects.filter(alert_type='warning', is_resolved=False).count()
        
        return Response({
            'total_patients': total_patients,
            'critical_alerts': critical_alerts,
            'warning_alerts': warning_alerts,
            'role': 'doctor',
        })
    else:
        vitals_count = VitalSign.objects.filter(patient=user).count()
        alerts_count = Alert.objects.filter(patient=user, is_resolved=False).count()
        latest_vital = VitalSign.objects.filter(patient=user).first()
        
        return Response({
            'vitals_count': vitals_count,
            'alerts_count': alerts_count,
            'latest_risk_level': latest_vital.risk_level if latest_vital else 'unknown',
            'role': 'patient',
        })
