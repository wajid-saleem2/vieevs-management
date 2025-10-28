from django.contrib import admin
from .models import Salary, Arrears, Deduction, BankSlip


@admin.register(Salary)
class SalaryAdmin(admin.ModelAdmin):
    list_display = [
        'employee', 'salary_month', 'pay_period_start', 'pay_period_end',
        'basic_salary', 'net_basic', 'total_arrears', 'gross_salary',
        'total_deductions', 'net_payroll', 'is_paid', 'created_at'
    ]
    list_filter = ['is_paid', 'salary_month', 'pay_period_start', 'created_at']
    search_fields = ['employee__full_name', 'employee__employee_code', 'employee__user__email']
    readonly_fields = [
        'salary_month', 'basic_salary', 'total_working_days', 'present_days',
        'absent_days', 'late_count', 'late_converted_absents', 'leave_days',
        'actual_working_days', 'net_basic', 'total_arrears', 'gross_salary',
        'advance_deduction', 'other_deductions', 'total_deductions', 'net_payroll',
        'created_at', 'updated_at'
    ]
    fieldsets = (
        ('Employee & Period', {
            'fields': ('employee', 'pay_period_start', 'pay_period_end', 'salary_month')
        }),
        ('Attendance Summary', {
            'fields': (
                'total_working_days', 'present_days', 'absent_days', 'leave_days',
                'late_count', 'late_converted_absents', 'actual_working_days'
            )
        }),
        ('Salary Calculation', {
            'fields': (
                'basic_salary', 'net_basic', 'total_arrears', 'gross_salary',
                'advance_deduction', 'other_deductions', 'total_deductions', 'net_payroll'
            )
        }),
        ('Payment', {
            'fields': ('is_paid', 'payment_date', 'payment_method', 'payment_reference')
        }),
        ('Metadata', {
            'fields': ('calculated_by', 'notes', 'created_at', 'updated_at')
        }),
    )


@admin.register(Arrears)
class ArrearsAdmin(admin.ModelAdmin):
    list_display = ['employee', 'amount', 'description', 'month_start', 'month_end', 'added_by', 'created_at']
    list_filter = ['month_start', 'month_end', 'created_at']
    search_fields = ['employee__full_name', 'employee__employee_code', 'description']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Deduction)
class DeductionAdmin(admin.ModelAdmin):
    list_display = ['employee', 'deduction_type', 'amount', 'description', 'month_start', 'month_end', 'added_by', 'created_at']
    list_filter = ['deduction_type', 'month_start', 'month_end', 'created_at']
    search_fields = ['employee__full_name', 'employee__employee_code', 'description']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(BankSlip)
class BankSlipAdmin(admin.ModelAdmin):
    list_display = [
        'employee_code', 'employee_name', 'bank_name', 'account_number',
        'salary_month', 'net_salary', 'generated_by', 'created_at'
    ]
    list_filter = ['salary_month', 'bank_name', 'created_at']
    search_fields = ['employee_code', 'employee_name', 'cnic', 'account_number', 'iban']
    readonly_fields = [
        'salary', 'employee_code', 'employee_name', 'cnic',
        'bank_name', 'account_title', 'universal_branch_code',
        'branch_code', 'account_number', 'iban',
        'salary_month', 'net_salary', 'generated_by',
        'created_at', 'updated_at'
    ]
    fieldsets = (
        ('Employee Information', {
            'fields': ('employee_code', 'employee_name', 'cnic')
        }),
        ('Bank Information', {
            'fields': (
                'bank_name', 'account_title', 'universal_branch_code',
                'branch_code', 'account_number', 'iban'
            )
        }),
        ('Salary Information', {
            'fields': ('salary', 'salary_month', 'net_salary')
        }),
        ('Metadata', {
            'fields': ('generated_by', 'created_at', 'updated_at')
        }),
    )

