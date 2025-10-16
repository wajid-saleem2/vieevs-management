from django.contrib import admin
from .models import Attendance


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
