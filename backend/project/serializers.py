from rest_framework import serializers
from .models import Team, TeamMember, Project, Task
from accounts.serializers import UserSerializer


class TeamMemberSerializer(serializers.ModelSerializer):
    """Serializer for team members with role"""
    employee = UserSerializer(read_only=True)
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
    project = ProjectSerializer(read_only=True)
    project_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'project', 'project_id',
            'created_by', 'status', 'date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'date', 'created_at', 'updated_at']


class TaskCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating tasks"""
    class Meta:
        model = Task
        fields = ['id', 'title', 'description', 'project', 'status']
        read_only_fields = ['id']
