from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from decimal import Decimal
from datetime import date, timedelta


class Arrears(models.Model):
    """
    Manual arrears/additions to employee salary
    HR/Admin can add arrears for specific employees
    """
    employee = models.ForeignKey(
        'accounts.Employee',
        on_delete=models.CASCADE,
        related_name='arrears'
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text="Arrears amount to add"
    )
    description = models.CharField(
        max_length=255,
        help_text="Reason for arrears"
    )
    month_start = models.DateField(help_text="Salary month start date")
    month_end = models.DateField(help_text="Salary month end date")
    
    added_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='added_arrears'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name_plural = 'Arrears'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.employee.full_name} - PKR {self.amount} - {self.description}"


class Deduction(models.Model):
    """
    Manual deductions from employee salary
    HR/Admin can add advance deductions or other deductions
    """
    DEDUCTION_TYPES = [
        ('Advance', 'Advance Deduction'),
        ('Other', 'Other Deduction'),
    ]
    
    employee = models.ForeignKey(
        'accounts.Employee',
        on_delete=models.CASCADE,
        related_name='deductions'
    )
    deduction_type = models.CharField(
        max_length=20,
        choices=DEDUCTION_TYPES,
        default='Other'
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text="Deduction amount"
    )
    description = models.CharField(
        max_length=255,
        help_text="Reason for deduction"
    )
    month_start = models.DateField(help_text="Salary month start date")
    month_end = models.DateField(help_text="Salary month end date")
    
    added_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='added_deductions'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.employee.full_name} - {self.deduction_type} - PKR {self.amount}"


class Salary(models.Model):
    """
    New comprehensive salary model with all required fields
    """
    # Employee Information (from Employee model)
    employee = models.ForeignKey(
        'accounts.Employee',
        on_delete=models.CASCADE,
        related_name='salaries'
    )
    
    # Salary Period
    salary_month = models.CharField(
        max_length=20,
        help_text="Salary month (e.g., 'October 2024')"
    )
    pay_period_start = models.DateField(help_text="Pay period start date")
    pay_period_end = models.DateField(help_text="Pay period end date")
    
    # Basic Salary (from Employee model)
    basic_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Monthly basic salary from employee profile"
    )
    
    # Working Days Calculation
    total_working_days = models.IntegerField(
        default=0,
        help_text="Total working days in the period (Mon-Fri)"
    )
    present_days = models.IntegerField(
        default=0,
        help_text="Days employee was present"
    )
    absent_days = models.IntegerField(
        default=0,
        help_text="Days employee was absent"
    )
    late_count = models.IntegerField(
        default=0,
        help_text="Number of times employee was late"
    )
    late_converted_absents = models.IntegerField(
        default=0,
        help_text="Absents from lates (4 lates = 1 absent)"
    )
    leave_days = models.IntegerField(
        default=0,
        help_text="Leave days (counted as absent)"
    )
    actual_working_days = models.IntegerField(
        default=0,
        help_text="Actual days worked after deductions"
    )
    
    # Net Basic (prorated salary based on working days)
    net_basic = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Salary based on actual working days"
    )
    
    # Arrears (manual additions)
    total_arrears = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Total arrears added manually"
    )
    
    # Gross Salary (Net Basic + Arrears)
    gross_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Net Basic + Arrears"
    )
    
    # Deductions
    advance_deduction = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Advance deduction amount"
    )
    other_deductions = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Other deductions"
    )
    total_deductions = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Total deductions (Advance + Other)"
    )
    
    # Net Payroll (Final amount to pay)
    net_payroll = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Gross Salary - Total Deductions"
    )
    
    # Payment Status
    is_paid = models.BooleanField(default=False)
    payment_date = models.DateField(null=True, blank=True)
    payment_method = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        choices=[
            ('Bank Transfer', 'Bank Transfer'),
            ('Cash', 'Cash'),
            ('Cheque', 'Cheque'),
        ]
    )
    payment_reference = models.CharField(max_length=100, blank=True, null=True)
    
    # Metadata
    calculated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='calculated_salaries'
    )
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['employee', 'pay_period_start', 'pay_period_end']
        ordering = ['-pay_period_start', '-pay_period_end']
        verbose_name_plural = 'Salaries'
    
    def __str__(self):
        return f"{self.employee.full_name} - {self.salary_month} - PKR {self.net_payroll}"
    
    def calculate_salary(self):
        """
        Calculate salary based on attendance and manual additions/deductions
        Business Rules:
        1. Total working days = Days in period excluding Sat/Sun
        2. 4 lates = 1 absent
        3. 1 absent is allowed without deduction
        4. Leave counts as absent
        5. Net Basic = (Basic Salary / Total Working Days) × Actual Working Days
        6. Gross Salary = Net Basic + Arrears
        7. Net Payroll = Gross Salary - (Advance Deduction + Other Deductions)
        """
        from attendance.models import AttendanceRecord
        
        # Get employee's basic salary
        self.basic_salary = self.employee.salary or Decimal('0.00')
        
        # Calculate total working days (Mon-Fri only)
        total_days = 0
        current_date = self.pay_period_start
        
        while current_date <= self.pay_period_end:
            day_name = current_date.strftime('%A')
            if day_name not in ['Saturday', 'Sunday']:
                total_days += 1
            current_date += timedelta(days=1)
        
        self.total_working_days = total_days
        
        # Get attendance records for this period
        attendances = AttendanceRecord.objects.filter(
            employee=self.employee,
            date__gte=self.pay_period_start,
            date__lte=self.pay_period_end,
        )
        
        # Count attendance types
        present_count = attendances.filter(attendance_type='Present').count()
        absent_count = attendances.filter(attendance_type='Absent').count()
        leave_count = attendances.filter(attendance_type='Leave').count()
        half_day_count = 0
        
        # Count late arrivals
        late_count = attendances.filter(
            attendance_type='Present',
            is_late=True
        ).count()
        
        # Calculate unmarked days as absents
        marked_days = present_count + absent_count + leave_count
        unmarked_days = self.total_working_days - marked_days
        
        # Total absents = marked absents + unmarked days + leaves
        total_absents = absent_count + unmarked_days + leave_count
        
        # Convert lates to absents (4 lates = 1 absent)
        late_absents = late_count // 4
        
        # Store values
        self.present_days = present_count
        self.absent_days = total_absents
        self.late_count = late_count
        self.late_converted_absents = late_absents
        self.leave_days = leave_count
        
        # Calculate actual working days
        # Present days + (Half days × 0.5) - late absents - (total absents - 1 allowed)
        allowed_absents = 1
        deductible_absents = max(0, total_absents + late_absents - allowed_absents)
        
        # Actual working days = Total - Deductible Absents
        actual_days = max(0, self.total_working_days - deductible_absents)
        self.actual_working_days = actual_days
        
        # Calculate Net Basic (prorated salary)
        if self.total_working_days > 0:
            per_day_salary = self.basic_salary / Decimal(str(self.total_working_days))
            self.net_basic = per_day_salary * Decimal(str(actual_days))
        else:
            self.net_basic = Decimal('0.00')
        
        # Calculate total arrears from Arrears model
        arrears = Arrears.objects.filter(
            employee=self.employee,
            month_start=self.pay_period_start,
            month_end=self.pay_period_end
        )
        self.total_arrears = sum(a.amount for a in arrears) or Decimal('0.00')
        
        # Calculate Gross Salary
        self.gross_salary = self.net_basic + self.total_arrears
        
        # Calculate total deductions from Deduction model
        deductions = Deduction.objects.filter(
            employee=self.employee,
            month_start=self.pay_period_start,
            month_end=self.pay_period_end
        )
        
        self.advance_deduction = sum(
            d.amount for d in deductions.filter(deduction_type='Advance')
        ) or Decimal('0.00')
        
        self.other_deductions = sum(
            d.amount for d in deductions.filter(deduction_type='Other')
        ) or Decimal('0.00')
        
        self.total_deductions = self.advance_deduction + self.other_deductions
        
        # Calculate Net Payroll (can be negative)
        self.net_payroll = self.gross_salary - self.total_deductions

        # If net payroll is negative, create a carry-forward deduction for the next pay period
        if self.net_payroll < Decimal('0.00'):
            owed_amount = abs(self.net_payroll)

            # Next pay period follows 21st -> 20th company cycle
            # Current period is [pay_period_start (21st), pay_period_end (20th)]
            # Next period: start = pay_period_end + 1 day, end = 20th of next month
            next_start = self.pay_period_end + timedelta(days=1)

            # Compute next_end as the 20th of the next month from next_start
            if next_start.month == 12:
                next_end = date(next_start.year + 1, 1, 20)
            else:
                next_end = date(next_start.year, next_start.month + 1, 20)

            # Avoid duplicate carry-forward entries if recalculated repeatedly
            description = f"Auto-generated: Carry-forward from negative net payroll ({self.salary_month})"
            Deduction.objects.get_or_create(
                employee=self.employee,
                deduction_type='Advance',
                amount=owed_amount,
                description=description,
                month_start=next_start,
                month_end=next_end,
                defaults={
                    'added_by': self.calculated_by
                }
            )
    
    def save(self, *args, **kwargs):
        """Override save to calculate salary before saving"""
        # Set salary month from pay_period_end
        if self.pay_period_end:
            self.salary_month = self.pay_period_end.strftime('%B %Y')
        
        self.calculate_salary()
        super().save(*args, **kwargs)


class BankSlip(models.Model):
    """
    Bank Slip for salary payment - contains all bank transfer details
    Generated from salary data for a specific month
    """
    # Reference to salary record
    salary = models.OneToOneField(
        Salary,
        on_delete=models.CASCADE,
        related_name='bank_slip'
    )
    
    # Employee Information (denormalized for easy access)
    employee_code = models.CharField(max_length=20, help_text="Employee ID")
    employee_name = models.CharField(max_length=200, help_text="Employee Name")
    cnic = models.CharField(max_length=15, help_text="CNIC Number")
    
    # Bank Information
    bank_name = models.CharField(max_length=100, help_text="Bank Name")
    account_title = models.CharField(max_length=200, help_text="Account Title (Employee Name)")
    universal_branch_code = models.CharField(max_length=10, help_text="Universal Branch Code (Bank Code)")
    branch_code = models.CharField(max_length=50, help_text="Branch Code")
    account_number = models.CharField(max_length=50, help_text="Account Number")
    iban = models.CharField(max_length=34, help_text="IBAN Number")
    
    # Salary Information
    salary_month = models.CharField(max_length=20, help_text="Salary Month")
    net_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Net Payroll Amount"
    )
    
    # Metadata
    generated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='generated_bank_slips'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Bank Slip'
        verbose_name_plural = 'Bank Slips'
    
    def __str__(self):
        return f"Bank Slip - {self.employee_name} - {self.salary_month}"
    
    @classmethod
    def generate_for_month(cls, salary_month, generated_by=None):
        """
        Generate bank slips for all salaries in a given month
        Returns: (created_count, skipped_count, errors)
        """
        from accounts.models import Employee, Bank
        
        # Get all salaries for the month
        salaries = Salary.objects.filter(salary_month=salary_month)
        
        created_count = 0
        skipped_count = 0
        errors = []
        
        for salary in salaries:
            try:
                # Check if bank slip already exists
                if hasattr(salary, 'bank_slip'):
                    skipped_count += 1
                    continue
                
                employee = salary.employee
                
                # Validate required fields
                if not employee.employee_code:
                    errors.append(f"{employee.full_name}: Missing employee code")
                    continue
                
                if not employee.cnic_number:
                    errors.append(f"{employee.full_name}: Missing CNIC")
                    continue
                
                if not employee.account_number:
                    errors.append(f"{employee.full_name}: Missing account number")
                    continue
                
                if not employee.iban:
                    errors.append(f"{employee.full_name}: Missing IBAN")
                    continue
                
                # Get bank information
                bank_name = ''
                universal_branch_code = ''
                
                if employee.bank:
                    bank_name = employee.bank.name
                    universal_branch_code = employee.bank.bank_code
                elif employee.bank_name:
                    bank_name = employee.bank_name
                    # Try to resolve legacy bank_name to a Bank record to fetch bank_code
                    matched_bank = Bank.objects.filter(name__iexact=employee.bank_name).first()
                    if matched_bank:
                        universal_branch_code = matched_bank.bank_code
                else:
                    errors.append(f"{employee.full_name}: Missing bank information")
                    continue
                
                # Create bank slip
                cls.objects.create(
                    salary=salary,
                    employee_code=employee.employee_code,
                    employee_name=employee.full_name or 'N/A',
                    cnic=employee.cnic_number,
                    bank_name=bank_name,
                    account_title=employee.full_name or 'N/A',
                    universal_branch_code=universal_branch_code,
                    branch_code=employee.branch_code or '',
                    account_number=employee.account_number,
                    iban=employee.iban,
                    salary_month=salary.salary_month,
                    net_salary=salary.net_payroll,
                    generated_by=generated_by
                )
                created_count += 1
                
            except Exception as e:
                errors.append(f"{salary.employee.full_name}: {str(e)}")
        
        return created_count, skipped_count, errors
