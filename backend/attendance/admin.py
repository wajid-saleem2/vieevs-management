from django.contrib import admin
from .models import Attendance, WorkingHours


@admin.register(WorkingHours)
class WorkingHoursAdmin(admin.ModelAdmin):
    list_display = [
        'working_start_time', 'working_end_time', 
        'break_start_time', 'break_end_time',
        'overtime_threshold', 'updated_by', 'updated_at'
    ]
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Working Hours', {
            'fields': ('working_start_time', 'working_end_time')
        }),
        ('Break Time', {
            'fields': ('break_start_time', 'break_end_time'),
            'description': 'Optional break time during working hours'
        }),
        ('Working Days', {
            'fields': ('working_days',),
            'description': 'List of working days (e.g., ["Monday", "Tuesday", ...])'
        }),
        ('Thresholds', {
            'fields': ('overtime_threshold', 'late_threshold', 'early_leave_threshold'),
            'description': 'Configure thresholds for overtime, late arrival, and early leave'
        }),
        ('Audit Trail', {
            'fields': ('updated_by', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def has_add_permission(self, request):
        """Prevent creating multiple instances"""
        return not WorkingHours.objects.exists()
    
    def has_delete_permission(self, request, obj=None):
        """Prevent deleting the singleton instance"""
        return False


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = [
        'employee', 'date', 'attendance_type', 'status',
        'check_in_time', 'check_out_time', 'approved_by'
    ]
    list_filter = ['status', 'attendance_type', 'date', 'employee']
    search_fields = ['employee__email', 'employee__username', 'notes']
    readonly_fields = ['created_at', 'updated_at', 'approved_at']
    date_hierarchy = 'date'
    
    fieldsets = (
        ('Employee Information', {
            'fields': ('employee', 'date')
        }),
        ('Attendance Details', {
            'fields': ('attendance_type', 'check_in_time', 'check_out_time', 'notes')
        }),
        ('Approval Status', {
            'fields': ('status', 'approved_by', 'approved_at', 'rejection_reason')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def get_readonly_fields(self, request, obj=None):
        """Make employee and date readonly after creation"""
        if obj:  # Editing an existing object
            return self.readonly_fields + ('employee', 'date')
        return self.readonly_fields
