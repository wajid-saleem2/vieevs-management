from rest_framework import serializers
from .models import Attendance, WorkingHours
from accounts.serializers import UserSerializer


class WorkingHoursSerializer(serializers.ModelSerializer):
    """Serializer for Working Hours configuration"""
    updated_by = UserSerializer(read_only=True)
    total_working_hours = serializers.SerializerMethodField()
    
    class Meta:
        model = WorkingHours
        fields = [
            'id', 'working_start_time', 'working_end_time', 'is_overnight_shift',
            'break_start_time', 'break_end_time', 'working_days',
            'overtime_threshold', 'late_threshold', 'early_leave_threshold',
            'total_working_hours', 'updated_by', 'updated_at', 'created_at'
        ]
        read_only_fields = ['id', 'updated_by', 'updated_at', 'created_at']
    
    def get_total_working_hours(self, obj):
        """Get calculated total working hours"""
        return obj.get_total_working_hours()
    
    def validate(self, data):
        """Validate working hours configuration"""
        working_start = data.get('working_start_time')
        working_end = data.get('working_end_time')
        is_overnight = data.get('is_overnight_shift', False)
        break_start = data.get('break_start_time')
        break_end = data.get('break_end_time')
        
        # For overnight shifts, start time should be greater than end time
        # For regular shifts, end time should be greater than start time
        if working_start and working_end:
            if not is_overnight and working_start >= working_end:
                raise serializers.ValidationError({
                    'working_end_time': 'End time must be after start time for regular shifts. Check "Overnight Shift" if your shift ends the next day.'
                })
            # For overnight shifts, we allow any time combination
            # because the end time is understood to be the next day
        
        # Validate break time if provided
        if break_start and break_end:
            if break_start >= break_end:
                raise serializers.ValidationError({
                    'break_end_time': 'Break end time must be after break start time'
                })
        
        # Validate working days
        working_days = data.get('working_days', [])
        if not working_days or len(working_days) == 0:
            raise serializers.ValidationError({
                'working_days': 'At least one working day must be selected'
            })
        
        valid_days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        for day in working_days:
            if day not in valid_days:
                raise serializers.ValidationError({
                    'working_days': f'Invalid day: {day}. Must be one of {valid_days}'
                })
        
        return data


class AttendanceSerializer(serializers.ModelSerializer):
    """Serializer for Attendance model"""
    employee = UserSerializer(read_only=True)
    approved_by = UserSerializer(read_only=True)
    employee_name = serializers.SerializerMethodField()
    employee_code = serializers.SerializerMethodField()
    working_hours_info = serializers.SerializerMethodField()
    
    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_name', 'employee_code',
            'date', 'attendance_type', 'check_in_time', 'check_out_time',
            'is_late', 'late_by_minutes', 'is_early_leave', 'early_leave_by_minutes',
            'working_hours_info', 'notes', 'status', 'approved_by', 'approved_at',
            'rejection_reason', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'employee', 'is_late', 'late_by_minutes', 
            'is_early_leave', 'early_leave_by_minutes',
            'approved_by', 'approved_at', 'created_at', 'updated_at'
        ]
    
    def get_employee_name(self, obj):
        """Get employee full name"""
        if hasattr(obj.employee, 'employee_profile'):
            return obj.employee.employee_profile.full_name
        return obj.employee.username or obj.employee.email
    
    def get_employee_code(self, obj):
        """Get employee code"""
        if hasattr(obj.employee, 'employee_profile'):
            return obj.employee.employee_profile.employee_code
        return None
    
    def get_working_hours_info(self, obj):
        """Get working hours configuration info"""
        working_hours = WorkingHours.get_instance()
        return {
            'start_time': working_hours.working_start_time.strftime('%H:%M') if working_hours.working_start_time else None,
            'end_time': working_hours.working_end_time.strftime('%H:%M') if working_hours.working_end_time else None,
            'is_overnight_shift': working_hours.is_overnight_shift,
            'late_threshold': working_hours.late_threshold,
            'early_leave_threshold': working_hours.early_leave_threshold,
        }


class AttendanceCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating and updating attendance - only requires type and notes"""
    
    class Meta:
        model = Attendance
        fields = ['id', 'attendance_type', 'notes']
        read_only_fields = ['id']


class AttendanceApprovalSerializer(serializers.ModelSerializer):
    """Serializer for approving/rejecting attendance"""
    
    class Meta:
        model = Attendance
        fields = ['status', 'rejection_reason']
    
    def validate_status(self, value):
        """Validate status is either Approved or Rejected"""
        if value not in ['Approved', 'Rejected']:
            raise serializers.ValidationError("Status must be either 'Approved' or 'Rejected'")
        return value
    
    def validate(self, data):
        """Validate rejection reason is provided when rejecting"""
        if data.get('status') == 'Rejected' and not data.get('rejection_reason'):
            raise serializers.ValidationError({
                'rejection_reason': 'Rejection reason is required when rejecting attendance'
            })
        return data
