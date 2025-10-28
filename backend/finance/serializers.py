from rest_framework import serializers
from .models import Salary, Arrears, Deduction, BankSlip
from accounts.models import Employee


class ArrearsSerializer(serializers.ModelSerializer):
    """Serializer for Arrears"""
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    added_by_email = serializers.CharField(source='added_by.email', read_only=True)
    
    class Meta:
        model = Arrears
        fields = [
            'id', 'employee', 'employee_name', 'employee_code',
            'amount', 'description', 'month_start', 'month_end',
            'added_by', 'added_by_email', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'added_by', 'created_at', 'updated_at']


class DeductionSerializer(serializers.ModelSerializer):
    """Serializer for Deductions"""
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    added_by_email = serializers.CharField(source='added_by.email', read_only=True)
    
    class Meta:
        model = Deduction
        fields = [
            'id', 'employee', 'employee_name', 'employee_code',
            'deduction_type', 'amount', 'description',
            'month_start', 'month_end',
            'added_by', 'added_by_email', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'added_by', 'created_at', 'updated_at']


class SalarySerializer(serializers.ModelSerializer):
    """Serializer for Salary with all employee details"""
    # Employee details from Employee model
    emp_id = serializers.CharField(source='employee.employee_code', read_only=True)
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    branch = serializers.CharField(source='employee.branch', read_only=True)
    department = serializers.CharField(source='employee.department', read_only=True)
    designation = serializers.CharField(source='employee.designation', read_only=True)
    cnic = serializers.CharField(source='employee.cnic_number', read_only=True)
    
    # Additional fields
    calculated_by_email = serializers.CharField(source='calculated_by.email', read_only=True)
    pay_period_display = serializers.SerializerMethodField()
    
    class Meta:
        model = Salary
        fields = [
            'id', 'employee', 'emp_id', 'employee_name', 'branch',
            'department', 'designation', 'cnic',
            'salary_month', 'pay_period_start', 'pay_period_end', 'pay_period_display',
            'basic_salary', 'total_working_days', 'present_days', 'absent_days',
            'late_count', 'late_converted_absents', 'leave_days', 'actual_working_days',
            'net_basic', 'total_arrears', 'gross_salary',
            'advance_deduction', 'other_deductions', 'total_deductions',
            'net_payroll', 'is_paid', 'payment_date', 'payment_method',
            'payment_reference', 'calculated_by', 'calculated_by_email',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'salary_month', 'basic_salary', 'total_working_days',
            'present_days', 'absent_days', 'late_count', 'late_converted_absents',
            'leave_days', 'actual_working_days', 'net_basic', 'total_arrears',
            'gross_salary', 'advance_deduction', 'other_deductions',
            'total_deductions', 'net_payroll', 'calculated_by',
            'created_at', 'updated_at'
        ]
    
    def get_pay_period_display(self, obj):
        """Get formatted pay period display"""
        return f"{obj.pay_period_start.strftime('%d %b %Y')} - {obj.pay_period_end.strftime('%d %b %Y')}"


class SalaryCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating salary records"""
    
    class Meta:
        model = Salary
        fields = ['employee', 'pay_period_start', 'pay_period_end', 'notes']
    
    def validate(self, data):
        """Validate salary creation data"""
        employee = data.get('employee')
        pay_period_start = data.get('pay_period_start')
        pay_period_end = data.get('pay_period_end')
        
        # Check if salary already exists for this employee and period
        existing = Salary.objects.filter(
            employee=employee,
            pay_period_start=pay_period_start,
            pay_period_end=pay_period_end
        ).exists()
        
        if existing:
            raise serializers.ValidationError({
                'employee': 'Salary record already exists for this employee and pay period'
            })
        
        # Validate date range
        if pay_period_start >= pay_period_end:
            raise serializers.ValidationError({
                'pay_period_end': 'Pay period end date must be after start date'
            })
        
        # Check if employee has salary configured
        if not employee.salary or employee.salary <= 0:
            raise serializers.ValidationError({
                'employee': 'Employee does not have a salary configured in their profile'
            })
        
        return data


class SalaryBreakdownSerializer(serializers.Serializer):
    """Serializer for salary breakdown summary"""
    total_employees = serializers.IntegerField()
    total_basic_salary = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_net_basic = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_arrears = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_gross_salary = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_deductions = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_net_payroll = serializers.DecimalField(max_digits=12, decimal_places=2)
    paid_count = serializers.IntegerField()
    unpaid_count = serializers.IntegerField()
    total_paid_amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_pending_amount = serializers.DecimalField(max_digits=12, decimal_places=2)


class BankSlipSerializer(serializers.ModelSerializer):
    """Serializer for Bank Slip"""
    generated_by_email = serializers.CharField(source='generated_by.email', read_only=True)
    
    class Meta:
        model = BankSlip
        fields = [
            'id', 'salary', 'employee_code', 'employee_name', 'cnic',
            'bank_name', 'account_title', 'universal_branch_code',
            'branch_code', 'account_number', 'iban',
            'salary_month', 'net_salary',
            'generated_by', 'generated_by_email',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'generated_by', 'created_at', 'updated_at']
