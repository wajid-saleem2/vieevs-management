from django.contrib import admin
from .models import Team, TeamMember, Project, Task


class TeamMemberInline(admin.TabularInline):
    model = TeamMember
    extra = 1


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ['name', 'created_by', 'is_active', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name', 'description']
    inlines = [TeamMemberInline]


@admin.register(TeamMember)
class TeamMemberAdmin(admin.ModelAdmin):
    list_display = ['team', 'employee', 'role', 'joined_at']
    list_filter = ['role', 'joined_at']
    search_fields = ['team__name', 'employee__email']


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ['name', 'team', 'status', 'start_date', 'deadline', 'created_by']
    list_filter = ['status', 'start_date', 'deadline']
    search_fields = ['name', 'description', 'team__name']


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'project', 'created_by', 'status', 'date']
    list_filter = ['status', 'date']
    search_fields = ['title', 'description', 'project__name', 'created_by__email']
