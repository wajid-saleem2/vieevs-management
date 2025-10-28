from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator, EmailValidator
from django.core.exceptions import ValidationError
import re
from datetime import datetime


def validate_cnic(value):
    """Validate CNIC format: #####-#######-#"""
    pattern = r'^\d{5}-\d{7}-\d{1}$'
    if not re.match(pattern, value):
        raise ValidationError('CNIC must be in format: #####-#######-#')


def validate_phone(value):
    """Validate phone format: 0000-0000000"""
    pattern = r'^\d{4}-\d{7}$'
    if not re.match(pattern, value):
        raise ValidationError('Phone number must be in format: 0000-0000000')


def validate_iban(value):
    """Validate IBAN format"""
    pattern = r'^[A-Z]{2}\d{2}[A-Z0-9]{1,30}$'
    if not re.match(pattern, value.upper()):
        raise ValidationError('Invalid IBAN format. Should start with 2 letters, followed by 2 digits, then alphanumeric characters.')


class Bank(models.Model):
    """Bank Model with predefined Pakistani banks"""
    name = models.CharField(max_length=100, unique=True)
    bank_code = models.CharField(max_length=10, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['name']
        verbose_name = 'Bank'
        verbose_name_plural = 'Banks'
    
    def __str__(self):
        return f"{self.name} ({self.bank_code})"


def generate_employee_code():
    """Generate employee code: VEE-###"""
    # New format removes year: VEE-001, VEE-002, ...
    last_employee = Employee.objects.filter(
        employee_code__startswith='VEE-'
    ).order_by('-employee_code').first()

    if last_employee and last_employee.employee_code:
        try:
            last_number = int(last_employee.employee_code.split('-')[-1])
        except (ValueError, IndexError):
            last_number = 0
        new_number = last_number + 1
    else:
        new_number = 1

    return f'VEE-{new_number:02d}'


class User(AbstractUser):
    """Custom User Model - Login credentials only"""
    
    class Role(models.TextChoices):
        HR = 'HR', 'HR Manager'
        PROJECT_MANAGER = 'PROJECT_MANAGER', 'Project Manager'
        EMPLOYEE = 'EMPLOYEE', 'Employee'
    
    email = models.EmailField(unique=True, help_text='Login email provided by admin')
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        blank=True,
        null=True,
        help_text='User role in the system (not needed for superusers)'
    )
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)  # Only True for admin panel access
    is_superuser = models.BooleanField(default=False)  # Only True for superusers
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Make username optional, use email for login
    username = models.CharField(max_length=150, unique=True, blank=True, null=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'User'
        verbose_name_plural = 'Users'
    
    def save(self, *args, **kwargs):
        # Auto-generate username from email if not provided
        if not self.username:
            self.username = self.email.split('@')[0]
        super().save(*args, **kwargs)
    
    def __str__(self):
        if self.is_superuser:
            return f"{self.email} - Administrator"
        return f"{self.email} - {self.get_role_display() if self.role else 'No Role'}"
    
    @property
    def is_hr(self):
        return self.role == self.Role.HR or self.is_superuser
    
    @property
    def is_project_manager(self):
        return self.role == self.Role.PROJECT_MANAGER
    
    @property
    def is_employee(self):
        return self.role == self.Role.EMPLOYEE


class Employee(models.Model):
    """Employee Profile with all personal and professional details"""
    
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]
    
    # Link to User account
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    
    # Personal Information
    full_name = models.CharField(max_length=200, help_text='Full Name', blank=True, null=True)
    father_name = models.CharField(max_length=200, help_text="Father's Name", blank=True, null=True)
    mother_name = models.CharField(max_length=200, blank=True, null=True, help_text="Mother's Name")
    
    cnic_number = models.CharField(
        max_length=15,
        unique=True,
        validators=[validate_cnic],
        help_text='Format: #####-#######-#',
        blank=True,
        null=True
    )
    
    date_of_birth = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True, null=True)
    
    # Address Information
    address = models.TextField(help_text='Permanent Address', blank=True, null=True)
    present_address = models.TextField(help_text='Present Address', blank=True, null=True)
    
    # Contact Information
    phone_number = models.CharField(
        max_length=12,
        validators=[validate_phone],
        help_text='Format: 0000-0000000',
        blank=True,
        null=True
    )
    emergency_contact = models.CharField(
        max_length=12,
        validators=[validate_phone],
        help_text='Emergency Contact Number - Format: 0000-0000000',
        blank=True,
        null=True
    )
    personal_email = models.EmailField(
        validators=[EmailValidator()],
        help_text='Personal email for information only',
        blank=True,
        null=True
    )
    
    # Bank Information
    bank = models.ForeignKey(
        Bank,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employees',
        help_text='Select bank from predefined list'
    )
    bank_name = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        help_text='Legacy field - use bank ForeignKey instead'
    )
    branch_name = models.CharField(max_length=100, blank=True, null=True)
    branch_code = models.CharField(max_length=50, blank=True, null=True)
    account_number = models.CharField(max_length=50, blank=True, null=True)
    iban = models.CharField(
        max_length=34,
        validators=[validate_iban],
        help_text='International Bank Account Number',
        blank=True,
        null=True
    )
    
    # Professional Information
    designation = models.CharField(max_length=100, blank=True, null=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    company_branch = models.CharField(
        max_length=100,
        default='DHA VEEIVS',
        help_text='Company branch location'
    )
    joining_date = models.DateField(blank=True, null=True)
    employee_code = models.CharField(
        max_length=20,
        unique=True,
        help_text='Format: VEE-##',
        blank=True,
        null=True
    )
    
    # Salary - Visible to HR and Admin only
    salary = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True,
        help_text='Monthly salary (visible to HR and Admin only)'
    )
    
    # Documents
    resume = models.FileField(
        upload_to='documents/resumes/',
        help_text='Resume/CV (PDF/DOCX)',
        blank=True,
        null=True
    )
    education_certificate = models.FileField(
        upload_to='documents/certificates/',
        help_text='Last Education Certificate (PDF/JPG/DOCX)',
        blank=True,
        null=True
    )
    cnic_front = models.FileField(
        upload_to='documents/cnic/',
        help_text='CNIC Front (JPG/PDF)',
        blank=True,
        null=True
    )
    cnic_back = models.FileField(
        upload_to='documents/cnic/',
        help_text='CNIC Back (JPG/PDF)',
        blank=True,
        null=True
    )
    passport_photo = models.ImageField(
        upload_to='documents/photos/',
        blank=True,
        null=True,
        help_text='Passport Size Picture (JPG/PNG)'
    )
    
    # Profile completion status
    is_profile_completed = models.BooleanField(default=False)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_employees',
        help_text='User who created this employee record'
    )
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Employee'
        verbose_name_plural = 'Employees'
    
    def save(self, *args, **kwargs):
        # Auto-generate employee code if not provided
        if not self.employee_code:
            self.employee_code = generate_employee_code()
        
        # Sync bank_name from bank ForeignKey if available
        if self.bank and not self.bank_name:
            self.bank_name = self.bank.name
        
        # Check if profile is completed
        required_fields = [
            self.full_name, self.father_name, self.cnic_number,
            self.address, self.present_address, self.phone_number,
            self.emergency_contact, self.personal_email,
            (self.bank or self.bank_name),  # Either bank FK or legacy bank_name
            self.branch_name, self.account_number, self.iban,
            self.designation, self.department, self.joining_date
        ]
        self.is_profile_completed = all(required_fields)
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.employee_code} - {self.full_name or self.user.email}"
    
    def clean(self):
        """Validate file types"""
        if self.resume:
            if not self.resume.name.endswith(('.pdf', '.docx')):
                raise ValidationError({'resume': 'Resume must be PDF or DOCX format'})
        
        if self.education_certificate:
            if not self.education_certificate.name.endswith(('.pdf', '.jpg', '.jpeg', '.docx')):
                raise ValidationError({'education_certificate': 'Certificate must be PDF, JPG, or DOCX format'})
        
        if self.cnic_front:
            if not self.cnic_front.name.endswith(('.jpg', '.jpeg', '.pdf')):
                raise ValidationError({'cnic_front': 'CNIC must be JPG or PDF format'})
        
        if self.cnic_back:
            if not self.cnic_back.name.endswith(('.jpg', '.jpeg', '.pdf')):
                raise ValidationError({'cnic_back': 'CNIC must be JPG or PDF format'})
        
        if self.passport_photo:
            if not self.passport_photo.name.endswith(('.jpg', '.jpeg', '.png')):
                raise ValidationError({'passport_photo': 'Photo must be JPG or PNG format'})
