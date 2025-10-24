from django.contrib import admin
from .models import EmployeeWorkingHours, CSVUploadLog, BiometricAttendance, AttendanceRecord


@admin.register(EmployeeWorkingHours)
class EmployeeWorkingHoursAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'working_start_time', 'working_end_time', 
        'is_overnight_shift', 'get_employees_count', 
        'is_active', 'created_at'
    ]
    list_filter = ['is_overnight_shift', 'is_active', 'created_at']
    search_fields = ['name', 'description']
    readonly_fields = ['created_at', 'updated_at', 'get_employees_count']
    filter_horizontal = ['employees']
    
    fieldsets = (
        ('Template Info', {
            'fields': ('name', 'description', 'is_active', 'created_by')
        }),
        ('Assigned Employees', {
            'fields': ('employees', 'get_employees_count')
        }),
        ('Working Hours', {
            'fields': (
                'working_start_time', 'working_end_time', 
                'is_overnight_shift', 'working_days'
            )
        }),
        ('Thresholds', {
            'fields': ('late_threshold', 'early_leave_threshold')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def get_employees_count(self, obj):
        return obj.employees.count()
    get_employees_count.short_description = 'Employees Assigned'


@admin.register(CSVUploadLog)
class CSVUploadLogAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'file_name', 'uploaded_by', 'status', 
        'total_records', 'successful_records', 'failed_records', 
        'upload_date'
    ]
    list_filter = ['status', 'upload_date']
    search_fields = ['file_name', 'uploaded_by__username']
    readonly_fields = [
        'uploaded_by', 'file_name', 'total_records', 
        'successful_records', 'failed_records', 'errors', 
        'upload_date'
    ]
    
    fieldsets = (
        ('Upload Info', {
            'fields': ('file_name', 'uploaded_by', 'status', 'notes')
        }),
        ('Results', {
            'fields': (
                'total_records', 'successful_records', 
                'failed_records', 'errors'
            )
        }),
        ('Timestamp', {
            'fields': ('upload_date',)
        }),
    )
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False


@admin.register(BiometricAttendance)
class BiometricAttendanceAdmin(admin.ModelAdmin):
    list_display = [
        'user_id', 'employee_name', 'employee', 'date', 
        'check_in_time', 'check_out_time', 'verify_mode', 
        'is_processed', 'created_at'
    ]
    list_filter = ['is_processed', 'verify_mode', 'date', 'created_at']
    search_fields = [
        '=id', 'user_id', 'employee_name', 
        'employee__user__username', 'employee__employee_code'
    ]
    readonly_fields = ['created_at']
    
    fieldsets = (
        ('Biometric Data', {
            'fields': (
                'user_id', 'employee_name', 'verify_mode'
            )
        }),
        ('Matched Employee', {
            'fields': ('employee', 'is_processed')
        }),
        ('Attendance Details', {
            'fields': (
                'date', 'check_in_time', 'check_out_time'
            )
        }),
        ('Upload Batch', {
            'fields': ('upload_batch',)
        }),
        ('Timestamps', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    def has_add_permission(self, request):
        # Only created via CSV upload
        return False


@admin.register(AttendanceRecord)
class AttendanceRecordAdmin(admin.ModelAdmin):
    list_display = [
        'employee', 'get_employee_code', 'date', 'attendance_type', 
        'source', 'check_in_time', 'is_late', 'late_by_minutes', 
        'is_early_leave', 'total_hours_worked'
    ]
    list_filter = [
        'attendance_type', 'source', 'is_late', 
        'is_early_leave', 'date'
    ]
    search_fields = [
        'employee__user__username', 'employee__user__email', 
        'employee__employee_code', 'notes'
    ]
    readonly_fields = [
        'is_late', 'late_by_minutes', 'is_early_leave', 
        'early_leave_by_minutes', 'total_hours_worked', 
        'created_at', 'updated_at'
    ]
    
    fieldsets = (
        ('Employee', {
            'fields': ('employee', 'date')
        }),
        ('Attendance', {
            'fields': (
                'attendance_type', 'source', 
                'check_in_time', 'check_out_time'
            )
        }),
        ('Late/Early Status (Auto-calculated)', {
            'fields': (
                'is_late', 'late_by_minutes', 
                'is_early_leave', 'early_leave_by_minutes'
            ),
            'classes': ('collapse',)
        }),
        ('Hours', {
            'fields': ('total_hours_worked',),
            'classes': ('collapse',)
        }),
        ('Additional Info', {
            'fields': ('notes', 'biometric_data', 'created_by')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def get_employee_code(self, obj):
        return obj.employee.employee_code if hasattr(obj.employee, 'employee_code') else '-'
    get_employee_code.short_description = 'Employee Code'
