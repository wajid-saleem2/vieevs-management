from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Employee


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin configuration for User model"""
    
    list_display = ['email', 'role', 'is_active', 'is_staff', 'is_superuser', 'created_at']
    list_filter = ['role', 'is_active', 'is_staff', 'is_superuser']
    search_fields = ['email', 'username']
    ordering = ['-created_at']
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('username', 'first_name', 'last_name')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'created_at', 'updated_at')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'role', 'is_active', 'is_staff'),
        }),
    )
    
    readonly_fields = ['created_at', 'updated_at', 'last_login']


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    """Admin configuration for Employee model"""
    
    list_display = [
        'employee_code', 'full_name', 'designation', 'department', 
        'user', 'phone_number', 'joining_date', 'created_at'
    ]
    list_filter = ['department', 'designation', 'gender', 'joining_date']
    search_fields = ['full_name', 'employee_code', 'cnic_number', 'phone_number', 'personal_email']
    ordering = ['-created_at']
    
    fieldsets = (
        ('User Account', {
            'fields': ('user', 'created_by')
        }),
        ('Personal Information', {
            'fields': (
                'full_name', 'father_name', 'mother_name',
                'cnic_number', 'date_of_birth', 'gender'
            )
        }),
        ('Address Information', {
            'fields': ('address', 'present_address')
        }),
        ('Contact Information', {
            'fields': ('phone_number', 'emergency_contact', 'personal_email')
        }),
        ('Bank Information', {
            'fields': (
                'bank_name', 'branch_name', 'branch_code',
                'account_number', 'iban'
            )
        }),
        ('Professional Information', {
            'fields': (
                'designation', 'department', 'joining_date',
                'employee_code', 'salary'
            )
        }),
        ('Documents', {
            'fields': (
                'resume', 'education_certificate',
                'cnic_front', 'cnic_back', 'passport_photo'
            )
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    readonly_fields = ['employee_code', 'created_at', 'updated_at', 'created_by']
    
    def save_model(self, request, obj, form, change):
        """Set created_by when creating new employee"""
        if not change:  # Only on creation
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

