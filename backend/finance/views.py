from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Q, Count
from decimal import Decimal
from .models import SalaryCalculation, SalaryPayment
from .serializers import (
    SalaryCalculationSerializer,
    SalaryCalculationCreateSerializer,
    SalaryPaymentSerializer,
    SalaryPaymentCreateSerializer,
    SalaryBreakdownSerializer
)


class SalaryCalculationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Salary Calculation
    - HR/Admin can view and manage all salary calculations
    - Employees can view only their own salary calculations
    """
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action in ['create']:
            return SalaryCalculationCreateSerializer
        return SalaryCalculationSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # HR, Admin can see all salary calculations for users with employee_profile
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return SalaryCalculation.objects.filter(
                employee__employee_profile__isnull=False  # Only users with employee profile
            ).select_related('employee', 'calculated_by')
        
        # Employees see only their own salary calculations
        else:
            return SalaryCalculation.objects.filter(
                employee=user
            ).select_related('employee', 'calculated_by')
    
    def perform_create(self, serializer):
        """Create salary calculation with calculated_by field"""
        serializer.save(calculated_by=self.request.user)
    
    @action(detail=False, methods=['post'])
    def calculate_all(self, request):
        """
        Calculate salary for all employees for a given month
        Requires: month_start, month_end in request data
        Only HR/Admin can use this
        """
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can calculate salaries for all employees'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        month_start = request.data.get('month_start')
        month_end = request.data.get('month_end')
        
        if not month_start or not month_end:
            return Response(
                {'error': 'month_start and month_end are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Convert string dates to date objects if needed
        from datetime import datetime
        if isinstance(month_start, str):
            month_start = datetime.strptime(month_start, '%Y-%m-%d').date()
        if isinstance(month_end, str):
            month_end = datetime.strptime(month_end, '%Y-%m-%d').date()
        
        # Get all active users with employee profile and salary configured
        from accounts.models import User
        employees = User.objects.filter(
            is_active=True
        ).exclude(
            employee_profile__isnull=True  # Must have employee profile
        ).exclude(
            employee_profile__salary__isnull=True  # Must have salary set
        ).exclude(
            employee_profile__salary=0  # Salary must be > 0
        )
        
        created_count = 0
        updated_count = 0
        skipped_count = 0
        errors = []
        
        for employee in employees:
            try:
                # Verify employee has salary
                if not hasattr(employee, 'employee_profile') or not employee.employee_profile.salary:
                    skipped_count += 1
                    errors.append({
                        'employee': employee.email,
                        'error': 'No salary configured'
                    })
                    continue
                
                # Check if salary calculation already exists
                salary_calc, created = SalaryCalculation.objects.get_or_create(
                    employee=employee,
                    month_start=month_start,
                    month_end=month_end,
                    defaults={'calculated_by': user}
                )
                
                if created:
                    created_count += 1
                else:
                    # Recalculate existing record
                    salary_calc.calculate_salary()
                    salary_calc.calculated_by = user
                    salary_calc.save()
                    updated_count += 1
                    
            except Exception as e:
                errors.append({
                    'employee': employee.email,
                    'error': str(e)
                })
        
        return Response({
            'message': 'Salary calculation completed',
            'created': created_count,
            'updated': updated_count,
            'skipped': skipped_count,
            'total': created_count + updated_count,
            'errors': errors
        })
    
    @action(detail=True, methods=['post'])
    def recalculate(self, request, pk=None):
        """Recalculate salary for a specific calculation"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can recalculate salaries'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        salary_calc = self.get_object()
        salary_calc.calculate_salary()
        salary_calc.calculated_by = user
        salary_calc.save()
        
        serializer = self.get_serializer(salary_calc)
        return Response({
            'message': 'Salary recalculated successfully',
            'data': serializer.data
        })
    
    @action(detail=False, methods=['get'])
    def breakdown(self, request):
        """Get salary breakdown summary for a month or all"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can view salary breakdown'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        month_start = request.query_params.get('month_start')
        month_end = request.query_params.get('month_end')
        
        queryset = SalaryCalculation.objects.filter(
            employee__employee_profile__isnull=False  # Only users with employee profile
        )
        
        if month_start and month_end:
            queryset = queryset.filter(month_start=month_start, month_end=month_end)
        
        # Calculate aggregates
        total_employees = queryset.count()
        
        aggregates = queryset.aggregate(
            total_base=Sum('base_salary'),
            total_deductions=Sum('deduction_amount'),
            total_final=Sum('final_salary'),
            paid_count=Count('id', filter=Q(is_paid=True)),
        )
        
        unpaid_count = total_employees - (aggregates['paid_count'] or 0)
        
        paid_amount = queryset.filter(is_paid=True).aggregate(
            total=Sum('final_salary')
        )['total'] or Decimal('0.00')
        
        pending_amount = queryset.filter(is_paid=False).aggregate(
            total=Sum('final_salary')
        )['total'] or Decimal('0.00')
        
        breakdown_data = {
            'total_employees': total_employees,
            'total_base_salary': aggregates['total_base'] or Decimal('0.00'),
            'total_deductions': aggregates['total_deductions'] or Decimal('0.00'),
            'total_final_salary': aggregates['total_final'] or Decimal('0.00'),
            'paid_count': aggregates['paid_count'] or 0,
            'unpaid_count': unpaid_count,
            'total_paid_amount': paid_amount,
            'total_pending_amount': pending_amount,
        }
        
        serializer = SalaryBreakdownSerializer(breakdown_data)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def current_month(self, request):
        """Get salary calculations for current company month"""
        from attendance.models import Attendance
        start_date, end_date = Attendance.get_current_month_range()
        
        queryset = self.get_queryset().filter(
            month_start=start_date,
            month_end=end_date
        )
        
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'month_start': start_date,
            'month_end': end_date,
            'salaries': serializer.data
        })
    
    @action(detail=False, methods=['get'])
    def unpaid(self, request):
        """Get unpaid salary calculations"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can view unpaid salaries'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset().filter(is_paid=False)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class SalaryPaymentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Salary Payment
    Only HR/Admin can manage salary payments
    """
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action in ['create']:
            return SalaryPaymentCreateSerializer
        return SalaryPaymentSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # Only HR, Admin can see salary payments
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return SalaryPayment.objects.all()
        
        # Employees cannot access this
        return SalaryPayment.objects.none()
    
    def create(self, request, *args, **kwargs):
        """Create salary payment (HR/Admin only)"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can make salary payments'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(paid_by=user)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recent salary payments"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can view salary payments'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset()[:20]  # Last 20 payments
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
