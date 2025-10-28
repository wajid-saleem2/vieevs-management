from rest_framework import serializers
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Employee, Bank


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model"""
    
    has_employee_profile = serializers.SerializerMethodField()
    is_profile_completed = serializers.SerializerMethodField()
    role_display = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'email', 'username', 'role', 'role_display', 'is_active', 'created_at', 
                  'has_employee_profile', 'is_profile_completed']
        read_only_fields = ['id', 'created_at']
    
    def get_has_employee_profile(self, obj):
        """Check if user has employee profile"""
        return hasattr(obj, 'employee_profile')
    
    def get_is_profile_completed(self, obj):
        """Check if employee profile is completed"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.is_profile_completed
        return False
    
    def get_role_display(self, obj):
        """Get role display name, showing Administrator for superusers"""
        if obj.is_superuser:
            return 'Administrator'
        return obj.get_role_display() if obj.role else 'No Role'


class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new users - Only email and password (Admin/HR only)"""
    
    password = serializers.CharField(write_only=True, min_length=8)
    
    class Meta:
        model = User
        fields = ['email', 'password', 'role']
    
    def validate_role(self, value):
        """Validate role based on creator's permissions"""
        request = self.context.get('request')
        
        if request and request.user:
            # HR cannot create admins or superusers
            if request.user.is_hr and not request.user.is_superuser:
                if value == 'ADMIN':
                    raise serializers.ValidationError('HR cannot create Admin users')
            
            # Only superuser can create HR
            if value == 'HR' and not request.user.is_superuser:
                raise serializers.ValidationError('Only Admin can create HR users')
        
        return value
    
    def create(self, validated_data):
        """Create user with hashed password and empty employee profile"""
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        
        # Employee profile is auto-created by signal, but ensure it exists
        if not hasattr(user, 'employee_profile'):
            Employee.objects.create(user=user, created_by=self.context['request'].user)
        else:
            # Update created_by if profile was created by signal
            user.employee_profile.created_by = self.context['request'].user
            user.employee_profile.save()
        
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user - Allows updating email, role, and is_active"""
    
    class Meta:
        model = User
        fields = ['email', 'role', 'is_active']
        
    def validate_role(self, value):
        """Validate role based on updater's permissions"""
        request = self.context.get('request')
        instance = self.instance
        
        if request and request.user and value != instance.role:
            # HR cannot change role to admin or create superusers
            if request.user.is_hr and not request.user.is_superuser:
                if value == 'ADMIN':
                    raise serializers.ValidationError('HR cannot set Admin role')
            
            # Only superuser can set HR role
            if value == 'HR' and not request.user.is_superuser:
                raise serializers.ValidationError('Only Admin can set HR role')
        
        return value


class EmployeeSerializer(serializers.ModelSerializer):
    """Serializer for Employee model - Full profile"""
    
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_role = serializers.SerializerMethodField()
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True, allow_null=True)
    
    class Meta:
        model = Employee
        fields = [
            'id', 'user', 'user_email', 'user_role', 'is_active',
            # Personal Information
            'full_name', 'father_name', 'mother_name',
            'cnic_number', 'date_of_birth', 'gender',
            # Address
            'address', 'present_address',
            # Contact
            'phone_number', 'emergency_contact', 'personal_email',
            # Bank
            'bank_name', 'branch_name', 'branch_code',
            'account_number', 'iban',
            # Professional
            'designation', 'department', 'company_branch', 'joining_date',
            'employee_code', 'salary',
            # Documents
            'resume', 'education_certificate',
            'cnic_front', 'cnic_back', 'passport_photo',
            # Status
            'is_profile_completed',
            # Metadata
            'created_by', 'created_by_email', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'employee_code', 'created_by', 'created_at', 
                            'updated_at', 'is_profile_completed', 'is_active']
    
    def get_user_role(self, obj):
        """Get user role display, showing Administrator for superusers"""
        if obj.user.is_superuser:
            return 'Administrator'
        return obj.user.get_role_display() if obj.user.role else 'No Role'
    
    def to_representation(self, instance):
        """Hide salary from non-HR/admin users"""
        data = super().to_representation(instance)
        request = self.context.get('request')
        
        if request and request.user:
            # Only show salary to HR, Admin, or the employee themselves
            if not (request.user.is_superuser or request.user.is_hr or 
                    request.user == instance.user):
                data.pop('salary', None)
        
        return data


class EmployeeProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for users to update their own employee profile"""
    
    class Meta:
        model = Employee
        fields = [
            # Personal Information
            'full_name', 'father_name', 'mother_name',
            'cnic_number', 'date_of_birth', 'gender',
            # Address
            'address', 'present_address',
            # Contact
            'phone_number', 'emergency_contact', 'personal_email',
            # Bank
            'bank_name', 'branch_name', 'branch_code',
            'account_number', 'iban',
            # Professional
            'designation', 'department', 'company_branch', 'joining_date',
            # Documents
            'resume', 'education_certificate',
            'cnic_front', 'cnic_back', 'passport_photo',
        ]
    
    def validate(self, data):
        """Validate that users cannot modify certain fields after completion"""
        request = self.context.get('request')
        
        # Only HR and Admin can update salary and certain professional fields
        if request and not (request.user.is_superuser or request.user.is_hr):
            # Users cannot change designation, department after profile is completed
            instance = self.instance
            if instance and instance.is_profile_completed:
                if 'designation' in data or 'department' in data:
                    raise serializers.ValidationError(
                        'Cannot modify designation or department. Contact HR for changes.'
                    )
        
        return data


class LoginSerializer(serializers.Serializer):
    """Serializer for user login with JWT token"""
    
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    
    def validate(self, data):
        """Validate credentials and return tokens"""
        email = data.get('email')
        password = data.get('password')
        
        if email and password:
            user = authenticate(
                request=self.context.get('request'),
                username=email,
                password=password
            )
            
            if not user:
                raise serializers.ValidationError('Invalid email or password')
            
            if not user.is_active:
                raise serializers.ValidationError('User account is disabled')
            
            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            
            data['user'] = user
            data['refresh'] = str(refresh)
            data['access'] = str(refresh.access_token)
        else:
            raise serializers.ValidationError('Must include email and password')
        
        return data


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for changing password"""
    
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    new_password_confirm = serializers.CharField(write_only=True, min_length=8)
    
    def validate(self, data):
        """Validate password change"""
        if data['new_password'] != data['new_password_confirm']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match'})
        return data
    
    def validate_old_password(self, value):
        """Check old password"""
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Old password is incorrect')
        return value


class BankSerializer(serializers.ModelSerializer):
    """Serializer for Bank model"""
    
    class Meta:
        model = Bank
        fields = ['id', 'name', 'bank_code', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']
