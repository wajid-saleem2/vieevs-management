from rest_framework import serializers
from .models import EmployeeWorkingHours, CSVUploadLog, BiometricAttendance, AttendanceRecord
from accounts.serializers import UserSerializer


class EmployeeWorkingHoursSerializer(serializers.ModelSerializer):
    """Serializer for Employee Working Hours (Template-based)"""
    employees_count = serializers.SerializerMethodField()
    assigned_employees = serializers.SerializerMethodField()
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    
    class Meta:
        model = EmployeeWorkingHours
        fields = [
            'id', 'name', 'description', 'employees', 'employees_count', 'assigned_employees',
            'working_start_time', 'working_end_time', 'is_overnight_shift',
            'working_days', 'late_threshold', 'early_leave_threshold', 'is_active',
            'created_by', 'created_by_email', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'employees_count']
    
    def get_employees_count(self, obj):
        """Get count of employees assigned to this template"""
        return obj.employees.count()
    
    def get_assigned_employees(self, obj):
        """Get list of assigned employees with basic info"""
        employees = obj.employees.all()[:10]  # Limit to first 10 for performance
        return [{
            'id': emp.id,
            'employee_code': emp.employee_code,
            'full_name': emp.full_name,
            'department': emp.department,
            'designation': emp.designation
        } for emp in employees]


class CSVUploadLogSerializer(serializers.ModelSerializer):
    """Serializer for CSV Upload Log"""
    uploaded_by_email = serializers.EmailField(source='uploaded_by.email', read_only=True)
    uploaded_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = CSVUploadLog
        fields = [
            'id', 'uploaded_by', 'uploaded_by_email', 'uploaded_by_name',
            'upload_date', 'file_name', 'total_records', 'successful_records',
            'failed_records', 'errors', 'status', 'notes'
        ]
        read_only_fields = ['id', 'upload_date']
    
    def get_uploaded_by_name(self, obj):
        if obj.uploaded_by and hasattr(obj.uploaded_by, 'employee_profile'):
            return obj.uploaded_by.employee_profile.full_name
        return obj.uploaded_by.email if obj.uploaded_by else 'Unknown'


class BiometricAttendanceSerializer(serializers.ModelSerializer):
    """Serializer for Biometric Attendance"""
    employee_email = serializers.EmailField(source='employee.user.email', read_only=True)
    employee_full_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    upload_batch_info = serializers.SerializerMethodField()
    
    class Meta:
        model = BiometricAttendance
        fields = [
            'id', 'user_id', 'employee', 'employee_email', 'employee_full_name',
            'employee_code', 'employee_name',
            'date', 'check_in_time', 'check_out_time', 'verify_mode',
            'is_processed', 'upload_batch', 'upload_batch_info', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
    
    def get_upload_batch_info(self, obj):
        if obj.upload_batch:
            return {
                'id': obj.upload_batch.id,
                'file_name': obj.upload_batch.file_name,
                'upload_date': obj.upload_batch.upload_date
            }
        return None


class AttendanceRecordSerializer(serializers.ModelSerializer):
    """Serializer for Attendance Record"""
    employee_email = serializers.EmailField(source='employee.user.email', read_only=True)
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    department = serializers.CharField(source='employee.department', read_only=True)
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True)
    working_hours_info = serializers.SerializerMethodField()
    verify_mode = serializers.SerializerMethodField()
    
    class Meta:
        model = AttendanceRecord
        fields = [
            'id', 'employee', 'employee_email', 'employee_name', 'employee_code', 'department',
            'date', 'attendance_type', 'source', 'biometric_data',
            'verify_mode',
            'check_in_time', 'check_out_time', 'is_late', 'late_by_minutes',
            'is_early_leave', 'early_leave_by_minutes', 'total_hours_worked',
            'notes', 'created_by', 'created_by_email', 'working_hours_info',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_late', 'late_by_minutes', 'is_early_leave', 
                           'early_leave_by_minutes', 'total_hours_worked', 
                           'created_at', 'updated_at']
    
    def get_working_hours_info(self, obj):
        """Get employee's assigned working hours template info"""
        wh = EmployeeWorkingHours.objects.filter(employees=obj.employee).first()
        if wh:
            return {
                'template_name': wh.name,
                'start_time': wh.working_start_time.strftime('%H:%M:%S'),
                'end_time': wh.working_end_time.strftime('%H:%M:%S'),
                'is_overnight': wh.is_overnight_shift,
                'late_threshold': wh.late_threshold,
                'early_leave_threshold': wh.early_leave_threshold
            }
        return None

    def get_verify_mode(self, obj):
        """Return verify_mode from linked biometric_data if present"""
        try:
            if obj.biometric_data:
                return obj.biometric_data.verify_mode
        except Exception:
            pass
        return None


class AttendanceRecordCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating attendance record manually"""
    
    class Meta:
        model = AttendanceRecord
        fields = [
            'employee', 'date', 'attendance_type', 'check_in_time',
            'check_out_time', 'notes'
        ]
    
    def validate(self, data):
        """Validate attendance record data"""
        employee = data.get('employee')
        date = data.get('date')
        
        # Check if attendance already exists for this employee and date
        qs = AttendanceRecord.objects.filter(employee=employee, date=date)
        # If updating an existing record, allow the same record (exclude self)
        if getattr(self, 'instance', None):
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            # employee may be an Employee instance; get a friendly identifier
            try:
                emp_identifier = employee.user.email
            except Exception:
                emp_identifier = getattr(employee, 'full_name', str(employee))
            raise serializers.ValidationError({
                'date': f'Attendance record already exists for {emp_identifier} on {date}'
            })
        
        # If attendance_type is Leave or Absent, check_in_time is not required
        attendance_type = data.get('attendance_type')
        if attendance_type in ['Leave', 'Absent']:
            data['check_in_time'] = None
            data['check_out_time'] = None
        
        return data


class AttendanceSummarySerializer(serializers.Serializer):
    """Serializer for attendance summary statistics"""
    total_working_days = serializers.IntegerField()
    present_days = serializers.IntegerField()
    absent_days = serializers.IntegerField()
    leave_days = serializers.IntegerField()
    late_count = serializers.IntegerField()
    total_hours_worked = serializers.DecimalField(max_digits=10, decimal_places=2)
