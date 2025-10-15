from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Team, TeamMember, Project, Task
from .serializers import (
    TeamSerializer, TeamCreateSerializer, TeamMemberSerializer,
    ProjectSerializer, TaskSerializer, TaskCreateUpdateSerializer
)


class TeamViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Team management
    Only HR, Admin, and PM can create/update/delete teams
    All authenticated users can view teams
    """
    permission_classes = [IsAuthenticated]
    queryset = Team.objects.all()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return TeamCreateSerializer
        return TeamSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Team.objects.all()
        elif user.role == 'PM':
            # PM can see teams they created or are members of
            return Team.objects.filter(
                Q(created_by=user) | Q(members__employee=user)
            ).distinct()
        else:
            # Regular employees see only their teams
            return Team.objects.filter(members__employee=user).distinct()

    def perform_create(self, serializer):
        # Only HR, Admin, PM can create teams
        user = self.request.user
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and Project Managers can create teams'},
                status=status.HTTP_403_FORBIDDEN
            )
        serializer.save(created_by=user)

    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        """Add a member to the team"""
        team = self.get_object()
        user = request.user

        # Check permission
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and PM can add team members'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = TeamMemberSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(team=team)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['delete'])
    def remove_member(self, request, pk=None):
        """Remove a member from the team"""
        team = self.get_object()
        user = request.user
        member_id = request.data.get('member_id')

        # Check permission
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and PM can remove team members'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            member = TeamMember.objects.get(id=member_id, team=team)
            member.delete()
            return Response({'message': 'Member removed successfully'}, status=status.HTTP_204_NO_CONTENT)
        except TeamMember.DoesNotExist:
            return Response({'error': 'Member not found'}, status=status.HTTP_404_NOT_FOUND)


class ProjectViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Project management
    Only HR, Admin, and PM can create/update/delete projects
    Team members can view their team's projects
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ProjectSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Project.objects.all()
        elif user.role == 'PM':
            # PM can see projects they created or their team's projects
            return Project.objects.filter(
                Q(created_by=user) | Q(team__members__employee=user)
            ).distinct()
        else:
            # Regular employees see only their team's projects
            return Project.objects.filter(team__members__employee=user).distinct()

    def perform_create(self, serializer):
        # Only HR, Admin, PM can create projects
        user = self.request.user
        if user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR, Admin, and Project Managers can create projects'},
                status=status.HTTP_403_FORBIDDEN
            )
        serializer.save(created_by=user)

    @action(detail=True, methods=['get'])
    def tasks(self, request, pk=None):
        """Get all tasks for a project"""
        project = self.get_object()
        tasks = project.tasks.all()
        serializer = TaskSerializer(tasks, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def my_tasks(self, request, pk=None):
        """Get current user's tasks for a project"""
        project = self.get_object()
        tasks = project.tasks.filter(created_by=request.user)
        serializer = TaskSerializer(tasks, many=True)
        return Response(serializer.data)


class TaskViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Task management (Daily Todo List)
    Employees can only manage their own tasks
    HR/Admin/PM can view all tasks
    """
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return TaskCreateUpdateSerializer
        return TaskSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            # HR and Admin can see all tasks
            return Task.objects.all()
        elif user.role == 'PM':
            # PM can see tasks of their team's projects
            return Task.objects.filter(project__team__members__employee=user).distinct()
        else:
            # Regular employees see only their own tasks
            return Task.objects.filter(created_by=user)

    def perform_create(self, serializer):
        """Create task - HR/PM can assign to team members, employees create their own tasks"""
        from rest_framework.exceptions import PermissionDenied, ValidationError
        
        print("=== TaskViewSet.perform_create called ===")
        print(f"User: {self.request.user}, Role: {self.request.user.role}")
        print(f"Request data: {self.request.data}")
        
        user = self.request.user
        project_id = self.request.data.get('project')
        assigned_to_id = self.request.data.get('assigned_to_id')
        
        # Check if project exists
        try:
            project = Project.objects.get(id=project_id)
            print(f"Project found: {project.name}")
        except Project.DoesNotExist:
            print("Project not found!")
            raise ValidationError({'error': 'Project not found'})
        
        # HR, Admin, and PM can assign tasks to any team member
        if user.role in ['HR', 'ADMIN', 'PM'] or user.is_superuser:
            print("User has permission to assign tasks")
            # If assigning to someone, check they're part of the project team
            if assigned_to_id:
                from accounts.models import User
                try:
                    assigned_user = User.objects.get(id=assigned_to_id)
                    print(f"Assigned user: {assigned_user.email}")
                    if not project.team.members.filter(employee=assigned_user).exists():
                        print("Assigned user is not part of the project team!")
                        raise PermissionDenied('Cannot assign task to user who is not part of the project team')
                except User.DoesNotExist:
                    print("Assigned user not found!")
                    raise ValidationError({'error': 'Assigned user not found'})
        else:
            print("Regular employee creating task")
            # Regular employees can only create tasks for projects they're part of
            if not project.team.members.filter(employee=user).exists():
                print("User is not part of the project team!")
                raise PermissionDenied('You can only create tasks for projects your team is working on')
        
        print("Saving task...")
        serializer.save(created_by=user)
        print("Task saved successfully!")

    def perform_update(self, serializer):
        """Users can only update their own tasks, or HR/Admin/PM can update any task"""
        from rest_framework.exceptions import PermissionDenied
        
        task = self.get_object()
        user = self.request.user
        
        if task.created_by != user and user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            raise PermissionDenied('You can only update your own tasks')
        
        serializer.save()

    def perform_destroy(self, instance):
        """Users can only delete their own tasks, or HR/Admin/PM can delete any task"""
        from rest_framework.exceptions import PermissionDenied
        
        user = self.request.user
        
        if instance.created_by != user and user.role not in ['HR', 'ADMIN', 'PM'] and not user.is_superuser:
            raise PermissionDenied('You can only delete your own tasks')
        
        instance.delete()

    @action(detail=False, methods=['get'])
    def my_tasks_today(self, request):
        """Get current user's tasks for today"""
        from datetime import date
        tasks = Task.objects.filter(created_by=request.user, date=date.today())
        serializer = self.get_serializer(tasks, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def by_project(self, request):
        """Get tasks grouped by project for current user"""
        project_id = request.query_params.get('project_id')
        if project_id:
            tasks = Task.objects.filter(created_by=request.user, project_id=project_id)
        else:
            tasks = Task.objects.filter(created_by=request.user)
        serializer = self.get_serializer(tasks, many=True)
        return Response(serializer.data)
