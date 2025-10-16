from django.db import models
from django.conf import settings
from datetime import date, timedelta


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
