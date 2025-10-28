from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Q, Count
from decimal import Decimal
from datetime import datetime
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from .models import Salary, Arrears, Deduction, BankSlip
from .serializers import (
    SalarySerializer,
    SalaryCreateSerializer,
    ArrearsSerializer,
    DeductionSerializer,
    SalaryBreakdownSerializer,
    BankSlipSerializer
)
from accounts.models import Employee


class SalaryPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class SalaryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Salary Management
    - HR/Admin can view and manage all salaries
    - Employees can view only their own salaries
    """
    permission_classes = [IsAuthenticated]
    pagination_class = SalaryPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['salary_month', 'is_paid', 'employee']
    search_fields = ['employee__full_name', 'employee__employee_code', 'salary_month']
    ordering_fields = ['pay_period_start', 'pay_period_end', 'net_payroll', 'created_at']
    ordering = ['-pay_period_start']
    
    def get_serializer_class(self):
        if self.action in ['create']:
            return SalaryCreateSerializer
        return SalarySerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # HR, Admin can see all salaries
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Salary.objects.select_related('employee', 'calculated_by').all()
        
        # Employees see only their own salaries
        if hasattr(user, 'employee_profile'):
            return Salary.objects.filter(
                employee=user.employee_profile
            ).select_related('employee', 'calculated_by')
        
        return Salary.objects.none()
    
    def perform_create(self, serializer):
        """Create salary with calculated_by field"""
        serializer.save(calculated_by=self.request.user)
    
    @action(detail=False, methods=['post'])
    def calculate_all(self, request):
        """
        Calculate salary for all employees for a given period
        Requires: pay_period_start, pay_period_end in request data
        Only HR/Admin can use this
        """
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can calculate salaries for all employees'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        pay_period_start = request.data.get('pay_period_start')
        pay_period_end = request.data.get('pay_period_end')
        
        if not pay_period_start or not pay_period_end:
            return Response(
                {'error': 'pay_period_start and pay_period_end are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Convert string dates to date objects if needed
        if isinstance(pay_period_start, str):
            pay_period_start = datetime.strptime(pay_period_start, '%Y-%m-%d').date()
        if isinstance(pay_period_end, str):
            pay_period_end = datetime.strptime(pay_period_end, '%Y-%m-%d').date()
        
        # Get all active employees with salary configured
        employees = Employee.objects.filter(
            user__is_active=True,
            salary__isnull=False
        ).exclude(salary=0)
        
        created_count = 0
        updated_count = 0
        skipped_count = 0
        errors = []
        
        for employee in employees:
            try:
                # Check if salary already exists
                salary, created = Salary.objects.get_or_create(
                    employee=employee,
                    pay_period_start=pay_period_start,
                    pay_period_end=pay_period_end,
                    defaults={'calculated_by': user}
                )
                
                if created:
                    created_count += 1
                else:
                    # Recalculate existing record
                    salary.calculate_salary()
                    salary.calculated_by = user
                    salary.save()
                    updated_count += 1
                    
            except Exception as e:
                errors.append({
                    'employee': employee.full_name or employee.employee_code,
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
        """Recalculate salary for a specific record"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can recalculate salaries'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        salary = self.get_object()
        salary.calculate_salary()
        salary.calculated_by = user
        salary.save()
        
        serializer = self.get_serializer(salary)
        return Response({
            'message': 'Salary recalculated successfully',
            'data': serializer.data
        })
    
    @action(detail=False, methods=['get'])
    def breakdown(self, request):
        """Get salary breakdown summary"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can view salary breakdown'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        pay_period_start = request.query_params.get('pay_period_start')
        pay_period_end = request.query_params.get('pay_period_end')
        
        queryset = Salary.objects.all()
        
        if pay_period_start and pay_period_end:
            queryset = queryset.filter(
                pay_period_start=pay_period_start,
                pay_period_end=pay_period_end
            )
        
        # Calculate aggregates
        total_employees = queryset.count()
        
        aggregates = queryset.aggregate(
            total_basic=Sum('basic_salary'),
            total_net_basic=Sum('net_basic'),
            total_arrears=Sum('total_arrears'),
            total_gross=Sum('gross_salary'),
            total_deductions=Sum('total_deductions'),
            total_net_payroll=Sum('net_payroll'),
            paid_count=Count('id', filter=Q(is_paid=True)),
        )
        
        unpaid_count = total_employees - (aggregates['paid_count'] or 0)
        
        paid_amount = queryset.filter(is_paid=True).aggregate(
            total=Sum('net_payroll')
        )['total'] or Decimal('0.00')
        
        pending_amount = queryset.filter(is_paid=False).aggregate(
            total=Sum('net_payroll')
        )['total'] or Decimal('0.00')
        
        breakdown_data = {
            'total_employees': total_employees,
            'total_basic_salary': aggregates['total_basic'] or Decimal('0.00'),
            'total_net_basic': aggregates['total_net_basic'] or Decimal('0.00'),
            'total_arrears': aggregates['total_arrears'] or Decimal('0.00'),
            'total_gross_salary': aggregates['total_gross'] or Decimal('0.00'),
            'total_deductions': aggregates['total_deductions'] or Decimal('0.00'),
            'total_net_payroll': aggregates['total_net_payroll'] or Decimal('0.00'),
            'paid_count': aggregates['paid_count'] or 0,
            'unpaid_count': unpaid_count,
            'total_paid_amount': paid_amount,
            'total_pending_amount': pending_amount,
        }
        
        serializer = SalaryBreakdownSerializer(breakdown_data)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def mark_paid(self, request, pk=None):
        """Mark salary as paid"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can mark salaries as paid'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        salary = self.get_object()
        
        if salary.is_paid:
            return Response(
                {'error': 'Salary is already marked as paid'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        salary.is_paid = True
        salary.payment_date = request.data.get('payment_date', datetime.now().date())
        salary.payment_method = request.data.get('payment_method', 'Bank Transfer')
        salary.payment_reference = request.data.get('payment_reference', '')
        salary.save()
        
        serializer = self.get_serializer(salary)
        return Response({
            'message': 'Salary marked as paid successfully',
            'data': serializer.data
        })


class ArrearsViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing Arrears
    Only HR/Admin can manage arrears
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ArrearsSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Arrears.objects.select_related('employee', 'added_by').all()
        
        return Arrears.objects.none()
    
    def create(self, request, *args, **kwargs):
        """Create arrears (HR/Admin only)"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can add arrears'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(added_by=user)
        
        # Recalculate salary if it exists
        employee = serializer.validated_data['employee']
        month_start = serializer.validated_data['month_start']
        month_end = serializer.validated_data['month_end']
        
        try:
            salary = Salary.objects.get(
                employee=employee,
                pay_period_start=month_start,
                pay_period_end=month_end
            )
            salary.calculate_salary()
            salary.save()
        except Salary.DoesNotExist:
            pass
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def destroy(self, request, *args, **kwargs):
        """Delete arrears and recalculate salary"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can delete arrears'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        arrears = self.get_object()
        employee = arrears.employee
        month_start = arrears.month_start
        month_end = arrears.month_end
        
        arrears.delete()
        
        # Recalculate salary if it exists
        try:
            salary = Salary.objects.get(
                employee=employee,
                pay_period_start=month_start,
                pay_period_end=month_end
            )
            salary.calculate_salary()
            salary.save()
        except Salary.DoesNotExist:
            pass
        
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeductionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing Deductions
    Only HR/Admin can manage deductions
    """
    permission_classes = [IsAuthenticated]
    serializer_class = DeductionSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return Deduction.objects.select_related('employee', 'added_by').all()
        
        return Deduction.objects.none()
    
    def create(self, request, *args, **kwargs):
        """Create deduction (HR/Admin only)"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can add deductions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(added_by=user)
        
        # Recalculate salary if it exists
        employee = serializer.validated_data['employee']
        month_start = serializer.validated_data['month_start']
        month_end = serializer.validated_data['month_end']
        
        try:
            salary = Salary.objects.get(
                employee=employee,
                pay_period_start=month_start,
                pay_period_end=month_end
            )
            salary.calculate_salary()
            salary.save()
        except Salary.DoesNotExist:
            pass
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def destroy(self, request, *args, **kwargs):
        """Delete deduction and recalculate salary"""
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can delete deductions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        deduction = self.get_object()
        employee = deduction.employee
        month_start = deduction.month_start
        month_end = deduction.month_end
        
        deduction.delete()
        
        # Recalculate salary if it exists
        try:
            salary = Salary.objects.get(
                employee=employee,
                pay_period_start=month_start,
                pay_period_end=month_end
            )
            salary.calculate_salary()
            salary.save()
        except Salary.DoesNotExist:
            pass
        
        return Response(status=status.HTTP_204_NO_CONTENT)





class SalaryPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class BankSlipViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for Bank Slip Management
    - HR/Admin can view and generate bank slips
    - Read-only for viewing, custom action for generation
    """
    permission_classes = [IsAuthenticated]
    serializer_class = BankSlipSerializer
    pagination_class = SalaryPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['salary_month', 'employee_code']
    search_fields = ['employee_name', 'employee_code', 'cnic', 'bank_name']
    ordering_fields = ['created_at', 'employee_name', 'net_salary']
    ordering = ['-created_at']
    
    def get_queryset(self):
        user = self.request.user
        
        # Only HR/Admin can view bank slips
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return BankSlip.objects.select_related('salary', 'generated_by').all()
        
        return BankSlip.objects.none()
    
    @action(detail=False, methods=['post'])
    def generate(self, request):
        """
        Generate bank slips for a specific salary month
        Requires: salary_month in request data (e.g., 'October 2024')
        Only HR/Admin can use this
        """
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can generate bank slips'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        salary_month = request.data.get('salary_month')
        
        if not salary_month:
            return Response(
                {'error': 'salary_month is required (e.g., "October 2024")'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Generate bank slips
        created_count, skipped_count, errors = BankSlip.generate_for_month(
            salary_month=salary_month,
            generated_by=user
        )
        
        return Response({
            'message': 'Bank slip generation completed',
            'created': created_count,
            'skipped': skipped_count,
            'errors': errors
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def available_months(self, request):
        """
        Get list of available salary months that have salaries calculated
        """
        user = request.user
        
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can view available months'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get distinct salary months from Salary model
        months = Salary.objects.values_list('salary_month', flat=True).distinct().order_by('-pay_period_end')
        
        return Response({
            'months': list(months)
        }, status=status.HTTP_200_OK)
