from rest_framework import permissions


class IsHROrAdmin(permissions.BasePermission):
    """
    Permission class to allow only HR and Admin users.
    """
    
    def has_permission(self, request, view):
        return request.user and (request.user.is_superuser or request.user.is_hr)


class IsHROrAdminOrOwner(permissions.BasePermission):
    """
    Permission class to allow HR, Admin, or the owner of the object.
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Admin and HR can access any employee
        if request.user.is_superuser or request.user.is_hr:
            return True
        
        # Users can access their own employee profile
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        return False


class CanCreateEmployee(permissions.BasePermission):
    """
    Permission to create users/employees.
    - Admin (Superuser) can create HR, Project Manager, and Employee
    - HR can create Project Manager and Employee (NOT HR or Admin)
    """
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Superuser can create anyone
        if request.user.is_superuser:
            return True
        
        # HR can create employees and project managers, but NOT HR or Admin
        if request.user.is_hr:
            role = request.data.get('role')
            if role in ['HR', 'ADMIN']:
                return False
            return True
        
        return False


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Object-level permission to only allow owners to edit their own profile.
    """
    
    def has_object_permission(self, request, view, obj):
        # Read permissions for authenticated users
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Write permissions only to the owner
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        return obj == request.user
