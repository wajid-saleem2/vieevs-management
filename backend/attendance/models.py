from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from datetime import date, timedelta


class WorkingHours(models.Model):
    """
    Company working hours configuration (Singleton Model)
    Only one instance should exist in the database
    """
    DAYS_OF_WEEK = [
        ('Monday', 'Monday'),
        ('Tuesday', 'Tuesday'),
        ('Wednesday', 'Wednesday'),
        ('Thursday', 'Thursday'),
        ('Friday', 'Friday'),
        ('Saturday', 'Saturday'),
        ('Sunday', 'Sunday'),
    ]
    
    working_start_time = models.TimeField(
        default='09:00:00',
        help_text="Company working start time"
    )
    working_end_time = models.TimeField(
        default='17:00:00',
        help_text="Company working end time"
    )
    is_overnight_shift = models.BooleanField(
        default=False,
        help_text="Check this if shift ends the next day (e.g., 7:30 PM to 4:30 AM)"
    )
    break_start_time = models.TimeField(
        null=True,
        blank=True,
        help_text="Break start time (optional)"
    )
    break_end_time = models.TimeField(
        null=True,
        blank=True,
        help_text="Break end time (optional)"
    )
    working_days = models.JSONField(
        default=list,
        help_text="List of working days (e.g., ['Monday', 'Tuesday', ...])"
    )
    overtime_threshold = models.IntegerField(
        default=8,
        validators=[MinValueValidator(1), MaxValueValidator(24)],
        help_text="Hours after which overtime is calculated"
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
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='working_hours_updates'
    )
    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Working Hours'
        verbose_name_plural = 'Working Hours'
    
    def __str__(self):
        return f"Working Hours: {self.working_start_time} - {self.working_end_time}"
    
    def save(self, *args, **kwargs):
        """Ensure only one instance exists (Singleton pattern)"""
        if not self.pk and WorkingHours.objects.exists():
            # If trying to create new instance when one exists, update existing
            existing = WorkingHours.objects.first()
            self.pk = existing.pk
        super().save(*args, **kwargs)
    
    @classmethod
    def get_instance(cls):
        """Get or create the singleton instance"""
        instance, created = cls.objects.get_or_create(
            pk=1,
            defaults={
                'working_start_time': '09:00:00',
                'working_end_time': '17:00:00',
                'working_days': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'overtime_threshold': 8,
                'late_threshold': 15,
                'early_leave_threshold': 15,
            }
        )
        return instance
    
    def is_working_day(self, day_name):
        """Check if a given day is a working day"""
        return day_name in self.working_days
    
    def get_total_working_hours(self):
        """Calculate total working hours (excluding break)"""
        from datetime import datetime, timedelta
        
        start = datetime.combine(date.today(), self.working_start_time)
        
        # Handle overnight shifts
        if self.is_overnight_shift:
            # End time is next day
            end = datetime.combine(date.today() + timedelta(days=1), self.working_end_time)
        else:
            # Same day
            end = datetime.combine(date.today(), self.working_end_time)
        
        total_hours = (end - start).total_seconds() / 3600
        
        # Subtract break time if configured
        if self.break_start_time and self.break_end_time:
            break_start = datetime.combine(date.today(), self.break_start_time)
            break_end = datetime.combine(date.today(), self.break_end_time)
            break_hours = (break_end - break_start).total_seconds() / 3600
            total_hours -= break_hours
        
        return total_hours


class Attendance(models.Model):
    """
    Attendance model for employees
    Company month runs from 21st to 20th of next month
    """
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    ]
    
    ATTENDANCE_TYPE_CHOICES = [
        ('Present', 'Present'),
        ('Absent', 'Absent'),
        ('Half Day', 'Half Day'),
        ('Work From Home', 'Work From Home'),
        ('Leave', 'Leave'),
    ]
    
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='attendances'
    )
    date = models.DateField()
    attendance_type = models.CharField(
        max_length=20,
        choices=ATTENDANCE_TYPE_CHOICES,
        default='Present'
    )
    check_in_time = models.TimeField(null=True, blank=True)
    check_out_time = models.TimeField(null=True, blank=True)
    is_late = models.BooleanField(default=False, help_text="Marked late based on working hours threshold")
    late_by_minutes = models.IntegerField(default=0, help_text="Minutes late from working start time")
    is_early_leave = models.BooleanField(default=False, help_text="Left early based on working hours threshold")
    early_leave_by_minutes = models.IntegerField(default=0, help_text="Minutes early from working end time")
    notes = models.TextField(blank=True, null=True, help_text="Reason for leave/absence or any notes")
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_attendances'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['employee', 'date']
        ordering = ['-date', '-created_at']
        indexes = [
            models.Index(fields=['employee', 'date']),
            models.Index(fields=['status']),
            models.Index(fields=['date']),
        ]
    
    def __str__(self):
        return f"{self.employee.email} - {self.date} - {self.attendance_type} ({self.status})"
    
    def calculate_late_early_status(self):
        """
        Calculate if employee is late or left early based on working hours configuration
        Updates is_late, late_by_minutes, is_early_leave, early_leave_by_minutes
        """
        working_hours = WorkingHours.get_instance()
        
        # Only calculate for Present and Work From Home attendance
        if self.attendance_type not in ['Present', 'Work From Home']:
            self.is_late = False
            self.late_by_minutes = 0
            self.is_early_leave = False
            self.early_leave_by_minutes = 0
            return
        
        # Calculate late arrival
        if self.check_in_time and working_hours.working_start_time:
            from datetime import datetime, timedelta
            
            # For overnight shifts, we need to handle times that cross midnight
            if working_hours.is_overnight_shift:
                # If check_in_time is before working_start_time (e.g., 02:28 vs 19:30),
                # it means they checked in on the next day
                if self.check_in_time < working_hours.working_start_time:
                    # Check-in is next day (early morning)
                    # Compare with start time from previous day
                    check_in_dt = datetime.combine(self.date, self.check_in_time)
                    start_dt = datetime.combine(self.date - timedelta(days=1), working_hours.working_start_time)
                    
                    # Calculate minutes difference
                    diff = (check_in_dt - start_dt).total_seconds() / 60
                else:
                    # Check-in is same day (evening/night)
                    check_in_dt = datetime.combine(self.date, self.check_in_time)
                    start_dt = datetime.combine(self.date, working_hours.working_start_time)
                    diff = (check_in_dt - start_dt).total_seconds() / 60
            else:
                # Regular shift - same day calculation
                check_in_dt = datetime.combine(self.date, self.check_in_time)
                start_dt = datetime.combine(self.date, working_hours.working_start_time)
                diff = (check_in_dt - start_dt).total_seconds() / 60
            
            if diff > working_hours.late_threshold:
                self.is_late = True
                self.late_by_minutes = int(diff)
            else:
                self.is_late = False
                self.late_by_minutes = 0
        
        # Calculate early leave
        if self.check_out_time and working_hours.working_end_time:
            from datetime import datetime, timedelta
            
            # For overnight shifts, end time is next day
            if working_hours.is_overnight_shift:
                # Check out should be on next day
                checkout_date = self.date + timedelta(days=1)
            else:
                checkout_date = self.date
            
            check_out_dt = datetime.combine(checkout_date, self.check_out_time)
            end_dt = datetime.combine(checkout_date, working_hours.working_end_time)
            
            # Calculate minutes difference (negative means early leave)
            diff = (end_dt - check_out_dt).total_seconds() / 60
            
            if diff > working_hours.early_leave_threshold:
                self.is_early_leave = True
                self.early_leave_by_minutes = int(diff)
            else:
                self.is_early_leave = False
                self.early_leave_by_minutes = 0
    
    def save(self, *args, **kwargs):
        """Override save to calculate late/early status before saving"""
        self.calculate_late_early_status()
        super().save(*args, **kwargs)
    
    @staticmethod
    def get_current_month_range():
        """
        Get the start and end date of the current company month (21st to 20th)
        """
        today = date.today()
        
        # If today is before the 21st, the month started on the 21st of last month
        if today.day < 21:
            start_date = date(today.year, today.month - 1 if today.month > 1 else 12, 21)
            if today.month == 1:
                start_date = date(today.year - 1, 12, 21)
            end_date = date(today.year, today.month, 20)
        else:
            # If today is on or after the 21st, the month started on the 21st of this month
            start_date = date(today.year, today.month, 21)
            if today.month == 12:
                end_date = date(today.year + 1, 1, 20)
            else:
                end_date = date(today.year, today.month + 1, 20)
        
        return start_date, end_date
    
    @staticmethod
    def get_month_range_for_date(target_date):
        """
        Get the start and end date of the company month for a specific date
        """
        # If the date is before the 21st, the month started on the 21st of last month
        if target_date.day < 21:
            start_date = date(target_date.year, target_date.month - 1 if target_date.month > 1 else 12, 21)
            if target_date.month == 1:
                start_date = date(target_date.year - 1, 12, 21)
            end_date = date(target_date.year, target_date.month, 20)
        else:
            # If the date is on or after the 21st, the month started on the 21st of this month
            start_date = date(target_date.year, target_date.month, 21)
            if target_date.month == 12:
                end_date = date(target_date.year + 1, 1, 20)
            else:
                end_date = date(target_date.year, target_date.month + 1, 20)
        
        return start_date, end_date
