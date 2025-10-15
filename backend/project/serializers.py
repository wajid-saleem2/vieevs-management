from rest_framework import serializers
from .models import Team, TeamMember, Project, Task
from accounts.serializers import UserSerializer


class TeamMemberUserSerializer(serializers.Serializer):
    """Custom serializer for team member with employee profile data"""
    id = serializers.IntegerField()
    email = serializers.EmailField()
    username = serializers.CharField()
    role = serializers.CharField()
    is_active = serializers.BooleanField()
    created_at = serializers.DateTimeField()
    # Computed fields
    role_display = serializers.SerializerMethodField()
    has_employee_profile = serializers.SerializerMethodField()
    is_profile_completed = serializers.SerializerMethodField()
    # Employee profile fields
    full_name = serializers.SerializerMethodField()
    employee_code = serializers.SerializerMethodField()
    designation = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()
    
    def get_role_display(self, obj):
        """Get role display name"""
        if obj.is_superuser:
            return 'Administrator'
        return obj.get_role_display() if obj.role else 'No Role'
    
    def get_has_employee_profile(self, obj):
        """Check if user has employee profile"""
        return hasattr(obj, 'employee_profile')
    
    def get_is_profile_completed(self, obj):
        """Check if employee profile is completed"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.is_profile_completed
        return False
    
    def get_full_name(self, obj):
        """Get employee full name if profile exists"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.full_name
        return None
    
    def get_employee_code(self, obj):
        """Get employee code if profile exists"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.employee_code
        return None
    
    def get_designation(self, obj):
        """Get designation if profile exists"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.designation
        return None
    
    def get_department(self, obj):
        """Get department if profile exists"""
        if hasattr(obj, 'employee_profile'):
            return obj.employee_profile.department
        return None


class TeamMemberSerializer(serializers.ModelSerializer):
    """Serializer for team members with role"""
    employee = TeamMemberUserSerializer(read_only=True)
    employee_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = TeamMember
        fields = ['id', 'employee', 'employee_id', 'role', 'joined_at']
        read_only_fields = ['id', 'joined_at']


class TeamSerializer(serializers.ModelSerializer):
    """Serializer for Team model"""
    members = TeamMemberSerializer(many=True, read_only=True)
    created_by = UserSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = [
            'id', 'name', 'description', 'created_by', 
            'members', 'member_count', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']

    def get_member_count(self, obj):
        return obj.members.count()


class TeamCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating teams with members"""
    members = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Team
        fields = ['id', 'name', 'description', 'members', 'is_active']
        read_only_fields = ['id']

    def create(self, validated_data):
        members_data = validated_data.pop('members', [])
        team = Team.objects.create(**validated_data)
        
        # Add team members
        for member_data in members_data:
            TeamMember.objects.create(
                team=team,
                employee_id=member_data['employee_id'],
                role=member_data['role']
            )
        
        return team


class ProjectSerializer(serializers.ModelSerializer):
    """Serializer for Project model"""
    team = TeamSerializer(read_only=True)
    team_id = serializers.IntegerField(write_only=True)
    created_by = UserSerializer(read_only=True)
    task_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'name', 'description', 'team', 'team_id',
            'created_by', 'start_date', 'deadline', 'status',
            'task_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']

    def get_task_count(self, obj):
        return obj.tasks.count()


class TaskSerializer(serializers.ModelSerializer):
    """Serializer for Task model (daily todo list)"""
    created_by = UserSerializer(read_only=True)
    assigned_to = UserSerializer(read_only=True)
    project = ProjectSerializer(read_only=True)
    project_id = serializers.IntegerField(write_only=True)
    assigned_to_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'project', 'project_id',
            'created_by', 'assigned_to', 'assigned_to_id', 'status', 'date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'date', 'created_at', 'updated_at']


class TaskCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating tasks"""
    assigned_to_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    
    class Meta:
        model = Task
        fields = ['id', 'title', 'description', 'project', 'assigned_to_id', 'status']
        read_only_fields = ['id']
    
    def create(self, validated_data):
        print("=== TaskCreateUpdateSerializer.create called ===")
        print(f"validated_data: {validated_data}")
        
        assigned_to_id = validated_data.pop('assigned_to_id', None)
        print(f"assigned_to_id: {assigned_to_id}")
        
        task = Task.objects.create(**validated_data)
        print(f"Task created: {task.id}, title: {task.title}")
        
        if assigned_to_id:
            task.assigned_to_id = assigned_to_id
            task.save()
            print(f"Task assigned to user {assigned_to_id}")
        
        print(f"Final task: {task}")
        return task
    
    def update(self, instance, validated_data):
        assigned_to_id = validated_data.pop('assigned_to_id', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if 'assigned_to_id' in self.initial_data:
            instance.assigned_to_id = assigned_to_id
        instance.save()
        return instance
