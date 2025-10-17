from rest_framework import serializers
from .models import SalaryCalculation, SalaryPayment
from accounts.serializers import UserSerializer


class SalaryCalculationSerializer(serializers.ModelSerializer):
    """Serializer for Salary Calculation"""
    employee = UserSerializer(read_only=True)
    calculated_by = UserSerializer(read_only=True)
    employee_name = serializers.SerializerMethodField()
    employee_code = serializers.SerializerMethodField()
    employee_bank_name = serializers.SerializerMethodField()
    employee_account_number = serializers.SerializerMethodField()
    month_display = serializers.SerializerMethodField()
    
    class Meta:
        model = SalaryCalculation
        fields = [
            'id', 'employee', 'employee_name', 'employee_code',
            'employee_bank_name', 'employee_account_number',
            'month_start', 'month_end', 'month_display',
            'total_working_days', 'present_days', 'absent_days',
            'half_days', 'leave_days', 'late_count',
            'late_converted_to_absent', 'allowed_absents', 'deductible_absents',
            'base_salary', 'per_day_salary', 'earned_salary',
            'deduction_amount', 'final_salary',
            'is_paid', 'payment_date', 'payment_method', 'payment_reference',
            'calculated_by', 'calculated_at', 'updated_at', 'notes'
        ]
        read_only_fields = [
            'id', 'employee', 'total_working_days', 'present_days',
            'absent_days', 'half_days', 'leave_days', 'late_count',
            'late_converted_to_absent', 'deductible_absents',
            'base_salary', 'per_day_salary', 'earned_salary',
            'deduction_amount', 'final_salary', 'calculated_by',
            'calculated_at', 'updated_at'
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
    
    def get_employee_bank_name(self, obj):
        """Get employee bank name"""
        if hasattr(obj.employee, 'employee_profile'):
            return obj.employee.employee_profile.bank_name
        return None
    
    def get_employee_account_number(self, obj):
        """Get employee account number"""
        if hasattr(obj.employee, 'employee_profile'):
            return obj.employee.employee_profile.account_number
        return None
    
    def get_month_display(self, obj):
        """Get formatted month display"""
        return f"{obj.month_start.strftime('%b %d, %Y')} - {obj.month_end.strftime('%b %d, %Y')}"


class SalaryCalculationCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating salary calculation"""
    
    class Meta:
        model = SalaryCalculation
        fields = ['employee', 'month_start', 'month_end', 'notes']
    
    def validate(self, data):
        """Validate salary calculation data"""
        employee = data.get('employee')
        month_start = data.get('month_start')
        month_end = data.get('month_end')
        
        # Check if calculation already exists for this employee and month
        existing = SalaryCalculation.objects.filter(
            employee=employee,
            month_start=month_start,
            month_end=month_end
        ).exists()
        
        if existing:
            raise serializers.ValidationError({
                'employee': f'Salary calculation already exists for this employee and month period'
            })
        
        # Validate date range
        if month_start >= month_end:
            raise serializers.ValidationError({
                'month_end': 'Month end date must be after month start date'
            })
        
        return data


class SalaryPaymentSerializer(serializers.ModelSerializer):
    """Serializer for Salary Payment"""
    salary_calculation = SalaryCalculationSerializer(read_only=True)
    paid_by = UserSerializer(read_only=True)
    
    class Meta:
        model = SalaryPayment
        fields = [
            'id', 'salary_calculation', 'amount_paid', 'payment_date',
            'payment_method', 'transaction_reference', 'bank_name',
            'account_number', 'paid_by', 'payment_proof', 'notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'paid_by', 'created_at', 'updated_at']


class SalaryPaymentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating salary payment"""
    
    class Meta:
        model = SalaryPayment
        fields = [
            'salary_calculation', 'amount_paid', 'payment_date',
            'payment_method', 'transaction_reference', 'bank_name',
            'account_number', 'payment_proof', 'notes'
        ]
    
    def validate_salary_calculation(self, value):
        """Validate that salary calculation is not already paid"""
        if hasattr(value, 'payment_record'):
            raise serializers.ValidationError('This salary has already been paid')
        return value
    
    def validate_amount_paid(self, value):
        """Validate payment amount"""
        if value <= 0:
            raise serializers.ValidationError('Payment amount must be greater than zero')
        return value


class SalaryBreakdownSerializer(serializers.Serializer):
    """Serializer for salary breakdown summary"""
    total_employees = serializers.IntegerField()
    total_base_salary = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_deductions = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_final_salary = serializers.DecimalField(max_digits=12, decimal_places=2)
    paid_count = serializers.IntegerField()
    unpaid_count = serializers.IntegerField()
    total_paid_amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_pending_amount = serializers.DecimalField(max_digits=12, decimal_places=2)
