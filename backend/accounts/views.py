from rest_framework import status, viewsets, permissions, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework_simplejwt.tokens import RefreshToken
from django_filters.rest_framework import DjangoFilterBackend
from django.views.decorators.csrf import csrf_exempt
from .models import User, Employee, Bank
from .serializers import (
    UserSerializer,
    UserCreateSerializer,
    UserUpdateSerializer,
    EmployeeSerializer,
    EmployeeProfileUpdateSerializer,
    LoginSerializer,
    ChangePasswordSerializer,
    BankSerializer
)
from .permissions import IsHROrAdmin, IsHROrAdminOrOwner, CanCreateEmployee


class EmployeePagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class UserViewSet(viewsets.ModelViewSet):
    """ViewSet for User CRUD operations (Admin and HR only)"""
    
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        return UserSerializer
    
    def get_permissions(self):
        """Set permissions based on action"""
        if self.action == 'create':
            return [IsAuthenticated(), CanCreateEmployee()]
        return [IsAuthenticated(), IsHROrAdmin()]
    
    def get_queryset(self):
        """Filter queryset based on user role"""
        user = self.request.user
        
        # Admin can see all users
        if user.is_superuser:
            return User.objects.all()
        
        # HR can see all users except superusers
        elif user.is_hr:
            return User.objects.filter(is_superuser=False)
        
        return User.objects.none()
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """Get current user profile with employee profile status"""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)


class EmployeeViewSet(viewsets.ModelViewSet):
    """ViewSet for Employee Profile operations"""
    
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = EmployeePagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    # Use valid model fields; for active status and role, reference related User fields
    filterset_fields = ['department', 'designation', 'is_profile_completed', 'user__is_active', 'user__role']
    search_fields = ['full_name', 'employee_code', 'cnic_number', 'personal_email', 'phone_number']
    ordering_fields = ['employee_code', 'full_name', 'joining_date', 'created_at']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action in ['update', 'partial_update']:
            # Check if user is updating their own profile
            if not (self.request.user.is_superuser or self.request.user.is_hr):
                return EmployeeProfileUpdateSerializer
        return EmployeeSerializer
    
    def get_permissions(self):
        """Set permissions based on action"""
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated(), IsHROrAdminOrOwner()]
        elif self.action in ['update', 'partial_update']:
            # Users can update their own profile, HR/Admin can update any
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsHROrAdmin()]
    
    def get_queryset(self):
        """Filter queryset based on user role"""
        user = self.request.user
        
        # Admin and HR can see all employees
        if user.is_superuser or user.is_hr:
            return Employee.objects.all()
        
        # Others can only see their own profile
        return Employee.objects.filter(user=user)
    
    def update(self, request, *args, **kwargs):
        """Update employee profile - users can update their own"""
        instance = self.get_object()
        
        # Check permission: HR/Admin can update any, others only their own
        if not (request.user.is_superuser or request.user.is_hr):
            if instance.user != request.user:
                return Response(
                    {'detail': 'You can only update your own profile'},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        return super().update(request, *args, **kwargs)
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """Get current user's employee profile"""
        try:
            employee = Employee.objects.get(user=request.user)
            serializer = self.get_serializer(employee)
            return Response(serializer.data)
        except Employee.DoesNotExist:
            return Response(
                {'detail': 'Employee profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['put', 'patch'])
    def complete_profile(self, request):
        """Complete user's own employee profile after first login"""
        try:
            employee = Employee.objects.get(user=request.user)
            serializer = EmployeeProfileUpdateSerializer(
                employee,
                data=request.data,
                partial=request.method == 'PATCH',
                context={'request': request}
            )
            
            if serializer.is_valid():
                serializer.save()
                return Response({
                    'message': 'Profile updated successfully',
                    'profile': EmployeeSerializer(employee, context={'request': request}).data
                })
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Employee.DoesNotExist:
            return Response(
                {'detail': 'Employee profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['get'])
    def by_department(self, request):
        """Get employees by department (HR and Admin only)"""
        if not (request.user.is_superuser or request.user.is_hr):
            return Response(
                {'detail': 'Permission denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        department = request.query_params.get('department', None)
        if department:
            employees = Employee.objects.filter(department=department)
            serializer = self.get_serializer(employees, many=True)
            return Response(serializer.data)
        
        return Response(
            {'detail': 'Department parameter required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    @action(detail=False, methods=['get'])
    def by_designation(self, request):
        """Get employees by designation (HR and Admin only)"""
        if not (request.user.is_superuser or request.user.is_hr):
            return Response(
                {'detail': 'Permission denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        designation = request.query_params.get('designation', None)
        if designation:
            employees = Employee.objects.filter(designation=designation)
            serializer = self.get_serializer(employees, many=True)
            return Response(serializer.data)
        
        return Response(
            {'detail': 'Designation parameter required'},
            status=status.HTTP_400_BAD_REQUEST
        )


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    """Login user with email and password - Returns JWT tokens"""
    serializer = LoginSerializer(data=request.data, context={'request': request})
    
    if serializer.is_valid():
        user = serializer.validated_data['user']
        user_data = UserSerializer(user).data
        
        # Check if employee profile exists and is completed
        try:
            employee = Employee.objects.get(user=user)
            user_data['is_profile_completed'] = employee.is_profile_completed
        except Employee.DoesNotExist:
            user_data['is_profile_completed'] = False
        
        return Response(
            {
                'message': 'Login successful',
                'access': serializer.validated_data['access'],
                'refresh': serializer.validated_data['refresh'],
                'user': user_data
            },
            status=status.HTTP_200_OK
        )
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@csrf_exempt
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_user(request):
    """Logout current user - Blacklist refresh token"""
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        
        return Response(
            {'message': 'Logout successful'},
            status=status.HTTP_200_OK
        )
    except Exception as e:
        return Response(
            {'detail': 'Invalid token'},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user(request):
    """Get current logged-in user details with employee profile"""
    user_data = UserSerializer(request.user).data
    
    # Add employee profile if exists
    try:
        employee = Employee.objects.get(user=request.user)
        user_data['employee_profile'] = EmployeeSerializer(employee, context={'request': request}).data
    except Employee.DoesNotExist:
        user_data['employee_profile'] = None
    
    return Response(user_data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    """Change password for current user"""
    serializer = ChangePasswordSerializer(
        data=request.data,
        context={'request': request}
    )
    
    if serializer.is_valid():
        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        
        return Response(
            {'message': 'Password changed successfully'},
            status=status.HTTP_200_OK
        )
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token(request):
    """Refresh access token using refresh token"""
    try:
        refresh = RefreshToken(request.data.get('refresh'))
        return Response({
            'access': str(refresh.access_token)
        })
    except Exception as e:
        return Response(
            {'detail': 'Invalid refresh token'},
            status=status.HTTP_400_BAD_REQUEST
        )


class BankViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for Bank - Read only for all authenticated users"""
    
    queryset = Bank.objects.filter(is_active=True)
    serializer_class = BankSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Allow search by name"""
        queryset = super().get_queryset()
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(name__icontains=search)
        return queryset

