from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from datetime import datetime, timedelta, time, date
import pytz


class EmployeeWorkingHours(models.Model):
    """
    Template-based working hours that can be assigned to multiple employees
    HR creates shift templates and assigns employees to them
    """
    name = models.CharField(
        max_length=100,
        unique=True,
        help_text="Template name (e.g., 'Day Shift 9-5', 'Night Shift')"
    )
    
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Description of this shift"
    )
    
    # Employees assigned to this template (Many-to-Many)
    employees = models.ManyToManyField(
        'accounts.Employee',
        related_name='working_hours',
        blank=True,
        help_text="Employees assigned to this shift"
    )
    
    working_start_time = models.TimeField(
        default='19:30:00',
        help_text="Shift start time"
    )
    
    working_end_time = models.TimeField(
        default='04:30:00',
        help_text="Shift end time"
    )
    
    is_overnight_shift = models.BooleanField(
        default=True,
        help_text="Check if shift ends next day (e.g., 7:30 PM to 4:30 AM)"
    )
    
    working_days = models.JSONField(
        default=list,
        help_text="List of working days, e.g., ['Monday', 'Tuesday', ...]"
    )
    
    late_threshold = models.IntegerField(
        default=15,
        validators=[MinValueValidator(1), MaxValueValidator(120)],
        help_text="Minutes after start time considered as late"
    )
    
    early_leave_threshold = models.IntegerField(
        default=15,
        validators=[MinValueValidator(1), MaxValueValidator(120)],
        help_text="Minutes before end time considered as early leave"
    )
    
    is_active = models.BooleanField(
        default=True,
        help_text="Is this template active"
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_working_hours'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Employee Working Hours'
        verbose_name_plural = 'Employee Working Hours'
        ordering = ['name']
    
    def __str__(self):
        overnight = " (Overnight)" if self.is_overnight_shift else ""
        return f"{self.name} - {self.working_start_time} to {self.working_end_time}{overnight}"
    
    def is_working_day(self, day_name):
        """Check if given day is a working day"""
        return day_name in self.working_days
    
    def get_employees_count(self):
        """Get count of employees assigned to this template"""
        return self.employees.count()


class CSVUploadLog(models.Model):
    """
    Log of CSV file uploads for attendance
    Tracks upload history and results
    """
    STATUS_CHOICES = [
        ('Processing', 'Processing'),
        ('Success', 'Success'),
        ('Partial', 'Partial Success'),
        ('Failed', 'Failed'),
    ]
    
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='csv_uploads'
    )
    
    upload_date = models.DateTimeField(auto_now_add=True)
    
    file_name = models.CharField(
        max_length=255,
        help_text="Name of uploaded CSV file"
    )
    
    total_records = models.IntegerField(
        default=0,
        help_text="Total rows in CSV"
    )
    
    successful_records = models.IntegerField(
        default=0,
        help_text="Successfully processed records"
    )
    
    failed_records = models.IntegerField(
        default=0,
        help_text="Failed to process records"
    )
    
    errors = models.JSONField(
        default=list,
        help_text="List of errors encountered: [{row, error, user_id}]"
    )
    
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Processing'
    )
    
    notes = models.TextField(
        blank=True,
        null=True,
        help_text="Additional notes about this upload"
    )
    
    class Meta:
        verbose_name = 'CSV Upload Log'
        verbose_name_plural = 'CSV Upload Logs'
        ordering = ['-upload_date']
    
    def __str__(self):
        return f"{self.file_name} - {self.upload_date.strftime('%Y-%m-%d %H:%M')} ({self.status})"


class BiometricAttendance(models.Model):
    """
    Raw biometric attendance data from CSV upload
    Stores data directly from biometric machine
    """
    user_id = models.CharField(
        max_length=50,
        help_text="User ID from biometric machine (e.g., '22')"
    )
    
    employee = models.ForeignKey(
        'accounts.Employee',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='biometric_records',
        help_text="Matched employee (by employee_code)"
    )
    
    employee_name = models.CharField(
        max_length=255,
        help_text="Name from biometric machine"
    )
    
    date = models.DateField(
        help_text="Attendance date"
    )
    
    check_in_time = models.TimeField(
        help_text="First punch time (check-in)"
    )
    
    check_out_time = models.TimeField(
        null=True,
        blank=True,
        help_text="Last punch time (check-out) - optional"
    )
    
    verify_mode = models.CharField(
        max_length=10,
        default='FP',
        help_text="Verification mode (FP = Fingerprint)"
    )
    
    is_processed = models.BooleanField(
        default=False,
        help_text="Whether this record has been processed into AttendanceRecord"
    )
    
    upload_batch = models.ForeignKey(
        CSVUploadLog,
        on_delete=models.CASCADE,
        related_name='biometric_records',
        help_text="CSV upload batch this record belongs to"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Biometric Attendance'
        verbose_name_plural = 'Biometric Attendance Records'
        ordering = ['-date', 'user_id']
        indexes = [
            models.Index(fields=['user_id', 'date']),
            models.Index(fields=['employee', 'date']),
            models.Index(fields=['is_processed']),
        ]
    
    def __str__(self):
        return f"User {self.user_id} ({self.employee_name}) - {self.date}"
    
    @staticmethod
    def match_employee_by_code(user_id):
        """
        Match biometric user_id with employee_code
        Example: user_id='22' matches 'EMP-2025-022' (last digits)
        Example: user_id='4' matches 'EMP-2025-004'
        """
        from accounts.models import Employee
        
        try:
            # Get all employees
            employees = Employee.objects.all()
            
            for emp in employees:
                if emp.employee_code:
                    # Extract last part of employee code (e.g., 'EMP-2025-022' -> '022')
                    code_parts = emp.employee_code.split('-')
                    if code_parts:
                        code_number = code_parts[-1]  # '022'
                        code_int = int(code_number)  # 22 (removes leading zeros)
                        
                        # Compare with user_id
                        if str(code_int) == str(user_id):
                            return emp
            
            return None
        except Exception as e:
            print(f"Error matching employee: {e}")
            return None


class AttendanceRecord(models.Model):
    """
    Processed attendance records
    Can be created from:
    1. CSV upload (biometric data)
    2. Manual entry by HR
    """
    ATTENDANCE_TYPE_CHOICES = [
        ('Present', 'Present'),
        ('Absent', 'Absent'),
        ('Leave', 'Leave'),
    ]
    
    SOURCE_CHOICES = [
        ('Biometric', 'Biometric Machine'),
        ('Manual', 'Manual Entry'),
    ]
    
    employee = models.ForeignKey(
        'accounts.Employee',
        on_delete=models.CASCADE,
        related_name='attendance_records'
    )
    
    date = models.DateField()
    
    attendance_type = models.CharField(
        max_length=20,
        choices=ATTENDANCE_TYPE_CHOICES,
        default='Present'
    )
    
    source = models.CharField(
        max_length=20,
        choices=SOURCE_CHOICES,
        default='Manual',
        help_text="How this record was created"
    )
    
    biometric_data = models.ForeignKey(
        BiometricAttendance,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='attendance_record',
        help_text="Link to biometric data if from CSV"
    )
    
    check_in_time = models.TimeField(
        null=True,
        blank=True,
        help_text="Actual check-in time"
    )
    
    check_out_time = models.TimeField(
        null=True,
        blank=True,
        help_text="Actual check-out time (optional)"
    )
    
    is_late = models.BooleanField(
        default=False,
        help_text="Arrived late based on employee's shift start time"
    )
    
    late_by_minutes = models.IntegerField(
        default=0,
        help_text="Minutes late from shift start time"
    )
    
    is_early_leave = models.BooleanField(
        default=False,
        help_text="Left early based on employee's shift end time"
    )
    
    early_leave_by_minutes = models.IntegerField(
        default=0,
        help_text="Minutes before shift end time"
    )
    
    total_hours_worked = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        help_text="Total hours worked (if check-out available)"
    )
    
    notes = models.TextField(
        blank=True,
        null=True,
        help_text="Leave reason or additional notes"
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_attendance_records',
        help_text="User who created this record (for manual entries)"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['employee', 'date']
        verbose_name = 'Attendance Record'
        verbose_name_plural = 'Attendance Records'
        ordering = ['-date']
        indexes = [
            models.Index(fields=['employee', 'date']),
            models.Index(fields=['attendance_type']),
            models.Index(fields=['date']),
            models.Index(fields=['is_late']),
        ]
    
    def __str__(self):
        employee_name = self.employee.full_name or self.employee.user.email
        return f"{employee_name} - {self.date} - {self.attendance_type}"
    
    def calculate_late_early_status(self):
        """
        Calculate if employee is late or left early
        Based on employee's assigned working hours template
        """
        # Get employee's working hours template
        emp_hours = EmployeeWorkingHours.objects.filter(employees=self.employee).first()
        if not emp_hours:
            # No working hours template assigned - skip calculation
            return
        
        if not self.check_in_time:
            return
        
        # Calculate late status
        shift_start = emp_hours.working_start_time
        check_in = self.check_in_time
        
        # Convert to datetime for comparison
        today = date.today()
        shift_start_dt = datetime.combine(today, shift_start)
        shift_end_dt = datetime.combine(today, emp_hours.working_end_time)
        check_in_dt = datetime.combine(today, check_in)
        
        # Handle overnight shift times
        if emp_hours.is_overnight_shift:
            # Shift end is next day for overnight shifts
            shift_end_dt = datetime.combine(today + timedelta(days=1), emp_hours.working_end_time)
            
            # For overnight shifts (e.g., 7:30 PM to 5:00 AM):
            # - If check-in is before noon (morning), it's next day
            # - If check-in is after noon (evening), it's today
            if check_in < time(12, 0):  # Morning check-in (before noon)
                check_in_dt = datetime.combine(today + timedelta(days=1), check_in)
        
        # Calculate late minutes - only if check-in is BEFORE shift end time
        if check_in_dt <= shift_end_dt:
            if check_in_dt > shift_start_dt:
                late_minutes = int((check_in_dt - shift_start_dt).total_seconds() / 60)
                
                if late_minutes > emp_hours.late_threshold:
                    self.is_late = True
                    self.late_by_minutes = late_minutes
                else:
                    self.is_late = False
                    self.late_by_minutes = 0
            else:
                self.is_late = False
                self.late_by_minutes = 0
        else:
            # Check-in after shift ended - not late, but absent/missed shift
            self.is_late = False
            self.late_by_minutes = 0
        
        # Calculate early leave status (if check-out time exists)
        if self.check_out_time and emp_hours.working_end_time:
            shift_end = emp_hours.working_end_time
            check_out = self.check_out_time
            
            shift_end_dt = datetime.combine(today, shift_end)
            check_out_dt = datetime.combine(today, check_out)
            
            # Handle overnight shift end time
            if emp_hours.is_overnight_shift:
                shift_end_dt = datetime.combine(today + timedelta(days=1), shift_end)
                
                # If check-out is before midnight, it's on next day
                if check_out < time(12, 0):
                    check_out_dt = datetime.combine(today + timedelta(days=1), check_out)
            
            # Calculate early leave minutes
            if check_out_dt < shift_end_dt:
                early_minutes = int((shift_end_dt - check_out_dt).total_seconds() / 60)
                
                if early_minutes > emp_hours.early_leave_threshold:
                    self.is_early_leave = True
                    self.early_leave_by_minutes = early_minutes
                else:
                    self.is_early_leave = False
                    self.early_leave_by_minutes = 0
            else:
                self.is_early_leave = False
                self.early_leave_by_minutes = 0
        
        # Calculate total hours worked (if both check-in and check-out exist)
        if self.check_in_time and self.check_out_time:
            check_in_dt = datetime.combine(today, self.check_in_time)
            check_out_dt = datetime.combine(today, self.check_out_time)
            
            # Handle overnight shift hours calculation
            if emp_hours.is_overnight_shift and self.check_out_time < self.check_in_time:
                check_out_dt = datetime.combine(today + timedelta(days=1), self.check_out_time)
            
            total_seconds = (check_out_dt - check_in_dt).total_seconds()
            self.total_hours_worked = round(total_seconds / 3600, 2)  # Convert to hours
    
    def save(self, *args, **kwargs):
        """Override save to auto-calculate late/early status"""
        if self.check_in_time and self.attendance_type == 'Present':
            self.calculate_late_early_status()
        super().save(*args, **kwargs)
    
    @staticmethod
    def get_current_month_range():
        """
        Get company month range (21st to 20th)
        Returns: (start_date, end_date)
        """
        today = date.today()
        
        if today.day >= 21:
            # Current month 21st to next month 20th
            start_date = date(today.year, today.month, 21)
            if today.month == 12:
                end_date = date(today.year + 1, 1, 20)
            else:
                end_date = date(today.year, today.month + 1, 20)
        else:
            # Previous month 21st to current month 20th
            if today.month == 1:
                start_date = date(today.year - 1, 12, 21)
            else:
                start_date = date(today.year, today.month - 1, 21)
            end_date = date(today.year, today.month, 20)
        
        return start_date, end_date
