from rest_framework import serializers
from .models import Attendance
from accounts.serializers import UserSerializer


class AttendanceSerializer(serializers.ModelSerializer):
    """Serializer for Attendance model"""
    employee = UserSerializer(read_only=True)
    approved_by = UserSerializer(read_only=True)
    employee_name = serializers.SerializerMethodField()
    employee_code = serializers.SerializerMethodField()
    
    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_name', 'employee_code',
            'date', 'attendance_type', 'check_in_time', 'check_out_time',
            'notes', 'status', 'approved_by', 'approved_at',
            'rejection_reason', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'employee', 'approved_by', 'approved_at',
            'created_at', 'updated_at'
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
