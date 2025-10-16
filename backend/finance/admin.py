from django.contrib import admin
from .models import SalaryCalculation, SalaryPayment


@admin.register(SalaryCalculation)
class SalaryCalculationAdmin(admin.ModelAdmin):
    list_display = [
        'employee', 'month_start', 'month_end', 'base_salary',
        'final_salary', 'deduction_amount', 'is_paid', 'calculated_at'
    ]
    list_filter = ['is_paid', 'month_start', 'calculated_at']
    search_fields = ['employee__email', 'employee__username']
    readonly_fields = [
        'total_working_days', 'present_days', 'absent_days',
        'half_days', 'leave_days', 'late_count', 'late_converted_to_absent',
        'deductible_absents', 'base_salary', 'per_day_salary',
        'earned_salary', 'deduction_amount', 'final_salary',
        'calculated_at', 'updated_at'
    ]
    fieldsets = (
        ('Employee Information', {
            'fields': ('employee', 'month_start', 'month_end')
        }),
        ('Attendance Summary', {
            'fields': (
                'total_working_days', 'present_days', 'absent_days',
                'half_days', 'leave_days', 'late_count',
                'late_converted_to_absent', 'allowed_absents', 'deductible_absents'
            )
        }),
        ('Salary Calculation', {
            'fields': (
                'base_salary', 'per_day_salary', 'earned_salary',
                'deduction_amount', 'final_salary'
            )
        }),
        ('Payment Status', {
            'fields': (
                'is_paid', 'payment_date', 'payment_method', 'payment_reference'
            )
        }),
        ('Metadata', {
            'fields': ('calculated_by', 'calculated_at', 'updated_at', 'notes')
        }),
    )


@admin.register(SalaryPayment)
class SalaryPaymentAdmin(admin.ModelAdmin):
    list_display = [
        'salary_calculation', 'amount_paid', 'payment_date',
        'payment_method', 'paid_by', 'created_at'
    ]
    list_filter = ['payment_method', 'payment_date', 'created_at']
    search_fields = [
        'salary_calculation__employee__email',
        'transaction_reference', 'bank_name'
    ]
    readonly_fields = ['created_at', 'updated_at']

