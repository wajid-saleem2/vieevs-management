from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Q
from datetime import datetime, date
from django.utils import timezone
from .models import Attendance, WorkingHours
from .serializers import (
    AttendanceSerializer,
    AttendanceCreateUpdateSerializer,
    AttendanceApprovalSerializer,
    WorkingHoursSerializer
)
import pytz


class AttendanceViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Attendance management
    - Employees can create and view their own attendance
    - HR/Admin/PM can view all attendance and approve/reject
    """
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return AttendanceCreateUpdateSerializer
        elif self.action in ['approve', 'reject']:
            return AttendanceApprovalSerializer
        return AttendanceSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # HR, Admin can see all attendance
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Attendance.objects.all()
        
        # PM can see attendance of their team members
        elif user.role == 'PM':
            # Get all team members where PM is part of the team
            from project.models import Team
            team_ids = Team.objects.filter(
                Q(created_by=user) | Q(members__employee=user)
            ).values_list('id', flat=True)
            
            # Get employees from these teams
            from project.models import TeamMember
            employee_ids = TeamMember.objects.filter(
                team_id__in=team_ids
            ).values_list('employee_id', flat=True)
            
            return Attendance.objects.filter(employee_id__in=employee_ids)
        
        # Regular employees see only their own attendance
        else:
            return Attendance.objects.filter(employee=user)
    
    def perform_create(self, serializer):
        """Create attendance for the logged-in employee with auto date and time"""
        user = self.request.user
        
        # Get current date and time in Asia/Karachi timezone
        
        karachi_tz = pytz.timezone('Asia/Karachi')
        now_utc = timezone.now()
        now_karachi = now_utc.astimezone(karachi_tz)
        today = now_karachi.date()
        current_time = now_karachi.time()
        
        # Check if attendance already exists for today
        existing = Attendance.objects.filter(
            employee=user,
            date=today
        ).first()
        
        if existing:
            raise serializers.ValidationError({
                'date': f'Attendance already marked for today ({today})'
            })
        
        # Save with auto-filled date and check_in_time
        serializer.save(
            employee=user, 
            status='Pending',
            date=today,
            check_in_time=current_time
        )
    
    def perform_update(self, serializer):
        """Only allow employees to update their own pending attendance"""
        attendance = self.get_object()
        user = self.request.user
        
        # Employees can only update their own attendance if it's still pending
        if attendance.employee != user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You can only update your own attendance')
        
        if attendance.status != 'Pending':
            from rest_framework.exceptions import ValidationError
            raise ValidationError(f'Cannot update attendance that has been {attendance.status.lower()}')
        
        serializer.save()
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Approve attendance (HR/Admin/PM only)"""
        user = request.user
        
        # Check permission
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and PM can approve attendance'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        attendance = self.get_object()
        
        if attendance.status != 'Pending':
            return Response(
                {'error': f'Attendance is already {attendance.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        attendance.status = 'Approved'
        attendance.approved_by = user
        attendance.approved_at = datetime.now()
        attendance.rejection_reason = None
        attendance.save()
        
        serializer = AttendanceSerializer(attendance)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        """Reject attendance (HR/Admin/PM only)"""
        user = request.user
        
        # Check permission
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and PM can reject attendance'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        attendance = self.get_object()
        
        if attendance.status != 'Pending':
            return Response(
                {'error': f'Attendance is already {attendance.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = AttendanceApprovalSerializer(data=request.data)
        if serializer.is_valid():
            attendance.status = 'Rejected'
            attendance.approved_by = user
            attendance.approved_at = datetime.now()
            attendance.rejection_reason = serializer.validated_data.get('rejection_reason')
            attendance.save()
            
            response_serializer = AttendanceSerializer(attendance)
            return Response(response_serializer.data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'])
    def my_attendance(self, request):
        """Get current user's attendance"""
        attendances = Attendance.objects.filter(employee=request.user)
        serializer = self.get_serializer(attendances, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def current_month(self, request):
        """Get attendance for the current company month (21st to 20th)"""
        start_date, end_date = Attendance.get_current_month_range()
        
        queryset = self.get_queryset().filter(
            date__gte=start_date,
            date__lte=end_date
        )
        
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'start_date': start_date,
            'end_date': end_date,
            'attendances': serializer.data
        })
    
    @action(detail=False, methods=['get'])
    def by_month(self, request):
        """Get attendance for a specific month (21st to 20th)
        Query params: year (int), month (int) - representing the month containing the 21st
        Example: year=2025, month=1 gives Jan 21 - Feb 20
        """
        try:
            year = int(request.query_params.get('year'))
            month = int(request.query_params.get('month'))
        except (TypeError, ValueError):
            return Response(
                {'error': 'Year and month parameters are required (integers)'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Calculate start and end dates for the company month
        from datetime import date as date_class
        try:
            start_date = date_class(year, month, 21)
            # Calculate end date (20th of next month)
            if month == 12:
                end_date = date_class(year + 1, 1, 20)
            else:
                end_date = date_class(year, month + 1, 20)
        except ValueError as e:
            return Response(
                {'error': f'Invalid date: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        queryset = self.get_queryset().filter(
            date__gte=start_date,
            date__lte=end_date
        )
        
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'start_date': start_date,
            'end_date': end_date,
            'attendances': serializer.data
        })
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending attendance records (for HR/Admin/PM)"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and PM can view pending attendance'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset().filter(status='Pending')
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get attendance statistics for current month"""
        user = request.user
        start_date, end_date = Attendance.get_current_month_range()
        
        # Employees see only their own stats
        if user.role == 'Employee':
            queryset = Attendance.objects.filter(
                employee=user,
                date__gte=start_date,
                date__lte=end_date
            )
        else:
            queryset = self.get_queryset().filter(
                date__gte=start_date,
                date__lte=end_date
            )
        
        total = queryset.count()
        pending = queryset.filter(status='Pending').count()
        approved = queryset.filter(status='Approved').count()
        rejected = queryset.filter(status='Rejected').count()
        
        # Count by attendance type (only approved)
        present = queryset.filter(status='Approved', attendance_type='Present').count()
        absent = queryset.filter(status='Approved', attendance_type='Absent').count()
        half_day = queryset.filter(status='Approved', attendance_type='Half Day').count()
        wfh = queryset.filter(status='Approved', attendance_type='Work From Home').count()
        leave = queryset.filter(status='Approved', attendance_type='Leave').count()
        
        return Response({
            'month_range': {
                'start': start_date,
                'end': end_date
            },
            'total': total,
            'pending': pending,
            'approved': approved,
            'rejected': rejected,
            'by_type': {
                'present': present,
                'absent': absent,
                'half_day': half_day,
                'work_from_home': wfh,
                'leave': leave
            }
        })


class WorkingHoursViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Working Hours management
    - All authenticated users can view working hours
    - Only HR/Admin can update working hours
    """
    serializer_class = WorkingHoursSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'put', 'patch']  # Only allow GET and PUT/PATCH (no POST/DELETE)
    
    def get_queryset(self):
        """Return the singleton working hours instance"""
        return WorkingHours.objects.all()
    
    def get_object(self):
        """Get or create the singleton instance"""
        return WorkingHours.get_instance()
    
    def list(self, request, *args, **kwargs):
        """Return the singleton instance as a single object (not a list)"""
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)
    
    def update(self, request, *args, **kwargs):
        """Update working hours (HR/Admin only)"""
        user = request.user
        
        # Check permissions
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can update working hours'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=kwargs.get('partial', False))
        
        if serializer.is_valid():
            serializer.save(updated_by=user)
            return Response(serializer.data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def partial_update(self, request, *args, **kwargs):
        """Partial update working hours"""
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)
    
    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def public(self, request):
        """Public endpoint to get working hours (no authentication required)"""
        instance = self.get_object()
        data = {
            'working_start_time': instance.working_start_time,
            'working_end_time': instance.working_end_time,
            'break_start_time': instance.break_start_time,
            'break_end_time': instance.break_end_time,
            'working_days': instance.working_days,
            'total_working_hours': instance.get_total_working_hours()
        }
        return Response(data)
