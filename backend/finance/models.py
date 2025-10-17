from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from decimal import Decimal
from datetime import date, timedelta


class SalaryCalculation(models.Model):
    """
    Monthly salary calculation for employees
    Based on attendance records for company month (21st to 20th)
    """
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='salary_calculations'
    )
    month_start = models.DateField(help_text="Month start date (21st)")
    month_end = models.DateField(help_text="Month end date (20th)")
    
    # Attendance Summary
    total_working_days = models.IntegerField(
        default=0,
        help_text="Total working days in month (excluding weekends)"
    )
    present_days = models.IntegerField(
        default=0,
        help_text="Total present days (including WFH)"
    )
    absent_days = models.IntegerField(
        default=0,
        help_text="Total absent days"
    )
    half_days = models.IntegerField(
        default=0,
        help_text="Total half days"
    )
    leave_days = models.IntegerField(
        default=0,
        help_text="Total leave days"
    )
    late_count = models.IntegerField(
        default=0,
        help_text="Total times employee was late"
    )
    late_converted_to_absent = models.IntegerField(
        default=0,
        help_text="Absent days from late arrivals (4 lates = 1 absent)"
    )
    allowed_absents = models.IntegerField(
        default=1,
        help_text="Number of absents allowed without deduction"
    )
    deductible_absents = models.IntegerField(
        default=0,
        help_text="Absents that will cause deduction (after allowed limit)"
    )
    
    # Salary Calculation
    base_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text="Employee's monthly base salary"
    )
    per_day_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Salary per working day (base_salary / total_working_days)"
    )
    earned_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Salary earned based on attendance"
    )
    deduction_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Total deduction amount"
    )
    final_salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text="Final salary after deductions"
    )
    
    # Payment Status
    is_paid = models.BooleanField(
        default=False,
        help_text="Has this salary been paid?"
    )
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
    payment_reference = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Transaction ID or reference number"
    )
    
    # Metadata
    calculated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='calculated_salaries'
    )
    calculated_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    notes = models.TextField(blank=True, null=True)
    
    class Meta:
        unique_together = ['employee', 'month_start', 'month_end']
        ordering = ['-month_start', '-month_end']
        indexes = [
            models.Index(fields=['employee', 'month_start']),
            models.Index(fields=['is_paid']),
        ]
    
    def __str__(self):
        return f"{self.employee.email} - {self.month_start} to {self.month_end} - PKR {self.final_salary}"
    
    def calculate_salary(self):
        """
        Calculate salary based on attendance records
        Business Rules:
        1. Total working days = Month days excluding Sat/Sun
        2. 4 lates = 1 absent
        3. 1 absent is allowed, more absents cause deduction
        4. Per day salary = Base salary / Total working days
        5. Final salary = Per day salary × Present days
        """
        from attendance.models import Attendance, WorkingHours
        
        # Get employee's base salary
        if hasattr(self.employee, 'employee_profile') and self.employee.employee_profile.salary:
            self.base_salary = self.employee.employee_profile.salary
        else:
            self.base_salary = Decimal('0.00')
            self.final_salary = Decimal('0.00')
            return
        
        # Calculate total working days (excluding weekends)
        working_hours = WorkingHours.get_instance()
        total_days = 0
        current_date = self.month_start
        
        while current_date <= self.month_end:
            day_name = current_date.strftime('%A')
            # Check if it's a working day (not Saturday or Sunday)
            if day_name not in ['Saturday', 'Sunday']:
                total_days += 1
            current_date += timedelta(days=1)
        
        self.total_working_days = total_days
        
        # Get attendance records for this month
        attendances = Attendance.objects.filter(
            employee=self.employee,
            date__gte=self.month_start,
            date__lte=self.month_end,
            status='Approved'  # Only count approved attendance
        )
        
        # Count attendance by type
        present_count = attendances.filter(attendance_type__in=['Present', 'Work From Home']).count()
        absent_count = attendances.filter(attendance_type='Absent').count()
        half_day_count = attendances.filter(attendance_type='Half Day').count()
        leave_count = attendances.filter(attendance_type='Leave').count()
        
        # Count late arrivals
        late_count = attendances.filter(
            attendance_type__in=['Present', 'Work From Home'],
            is_late=True
        ).count()
        
        # Calculate unmarked days (days with no attendance record)
        # These should be counted as absents
        marked_days = present_count + absent_count + half_day_count + leave_count
        unmarked_days = self.total_working_days - marked_days
        
        # Total absents = marked absents + unmarked days
        total_absent_count = absent_count + unmarked_days
        
        self.present_days = present_count
        self.absent_days = total_absent_count  # Include unmarked days
        self.half_days = half_day_count
        self.leave_days = leave_count
        self.late_count = late_count
        
        # Convert lates to absents (4 lates = 1 absent)
        late_absents = late_count // 4
        self.late_converted_to_absent = late_absents
        
        # Total absents including late-converted absents
        total_absents = total_absent_count + late_absents
        
        # Calculate deductible absents (1 absent is allowed)
        if total_absents > self.allowed_absents:
            self.deductible_absents = total_absents - self.allowed_absents
        else:
            self.deductible_absents = 0
        
        # Calculate per day salary
        if self.total_working_days > 0:
            self.per_day_salary = self.base_salary / Decimal(str(self.total_working_days))
        else:
            self.per_day_salary = Decimal('0.00')
        
        # Calculate days actually worked (for earned salary calculation)
        # Present days + (Half days × 0.5) + Leave days (counted as present)
        days_worked = Decimal(str(present_count)) + (Decimal(str(half_day_count)) * Decimal('0.5')) + Decimal(str(leave_count))
        
        # Calculate earned salary (for display/tracking purposes)
        self.earned_salary = self.per_day_salary * days_worked
        
        # Calculate actual deductible absents considering half days
        # If employee worked 1.5 days out of 21, they were absent for 19.5 days
        actual_absent_days = Decimal(str(self.total_working_days)) - days_worked
        
        # Deductible absents = actual absents - allowed (but not less than 0)
        deductible_absent_days = actual_absent_days - Decimal(str(self.allowed_absents))
        if deductible_absent_days < 0:
            deductible_absent_days = Decimal('0.00')
        
        # Calculate deduction amount
        self.deduction_amount = self.per_day_salary * deductible_absent_days
        
        # Calculate final salary (base salary - deduction)
        self.final_salary = self.base_salary - self.deduction_amount
        
        # Make sure final salary doesn't go below 0
        if self.final_salary < 0:
            self.final_salary = Decimal('0.00')
        
        # Make sure final salary doesn't exceed base salary
        if self.final_salary > self.base_salary:
            self.final_salary = self.base_salary
    
    def save(self, *args, **kwargs):
        """Override save to calculate salary before saving"""
        self.calculate_salary()
        super().save(*args, **kwargs)


class SalaryPayment(models.Model):
    """
    Record of salary payment transactions
    """
    salary_calculation = models.OneToOneField(
        SalaryCalculation,
        on_delete=models.CASCADE,
        related_name='payment_record'
    )
    amount_paid = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text="Actual amount paid"
    )
    payment_date = models.DateField()
    payment_method = models.CharField(
        max_length=50,
        choices=[
            ('Bank Transfer', 'Bank Transfer'),
            ('Cash', 'Cash'),
            ('Cheque', 'Cheque'),
        ]
    )
    transaction_reference = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text="Bank transaction ID or cheque number"
    )
    bank_name = models.CharField(max_length=100, blank=True, null=True)
    account_number = models.CharField(max_length=50, blank=True, null=True)
    
    paid_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='salary_payments_made'
    )
    payment_proof = models.FileField(
        upload_to='finance/payment_proofs/',
        blank=True,
        null=True,
        help_text="Upload payment receipt or proof"
    )
    notes = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-payment_date']
    
    def __str__(self):
        return f"Payment: {self.salary_calculation.employee.email} - PKR {self.amount_paid} on {self.payment_date}"
    
    def save(self, *args, **kwargs):
        """Update salary calculation payment status"""
        super().save(*args, **kwargs)
        
        # Mark salary calculation as paid
        self.salary_calculation.is_paid = True
        self.salary_calculation.payment_date = self.payment_date
        self.salary_calculation.payment_method = self.payment_method
        self.salary_calculation.payment_reference = self.transaction_reference
        self.salary_calculation.save(update_fields=['is_paid', 'payment_date', 'payment_method', 'payment_reference'])
