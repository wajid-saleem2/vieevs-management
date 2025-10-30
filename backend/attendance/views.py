from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Q
from datetime import datetime, date
import csv
import io

from .models import EmployeeWorkingHours, CSVUploadLog, BiometricAttendance, AttendanceRecord
from .serializers import (
    EmployeeWorkingHoursSerializer,
    CSVUploadLogSerializer,
    BiometricAttendanceSerializer,
    AttendanceRecordSerializer,
    AttendanceRecordCreateSerializer,
    AttendanceSummarySerializer
)


class EmployeeWorkingHoursViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Employee Working Hours Templates
    HR/Admin can create shift templates and assign employees
    """
    permission_classes = [IsAuthenticated]
    serializer_class = EmployeeWorkingHoursSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return EmployeeWorkingHours.objects.all()
        else:
            # Employees can see templates they're assigned to
            if hasattr(user, 'employee_profile'):
                return EmployeeWorkingHours.objects.filter(employees=user.employee_profile)
            return EmployeeWorkingHours.objects.none()
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['post'])
    def assign_employees(self, request, pk=None):
        """
        Assign multiple employees to this working hours template
        Body: {"employee_ids": [1, 2, 3]}
        """
        template = self.get_object()
        employee_ids = request.data.get('employee_ids', [])
        
        from accounts.models import Employee
        employees = Employee.objects.filter(id__in=employee_ids)
        
        # Add employees to template
        template.employees.add(*employees)
        
        return Response({
            'message': f'Assigned {employees.count()} employees to template',
            'template': self.get_serializer(template).data
        })
    
    @action(detail=True, methods=['post'])
    def remove_employees(self, request, pk=None):
        """
        Remove employees from this working hours template
        Body: {"employee_ids": [1, 2, 3]}
        """
        template = self.get_object()
        employee_ids = request.data.get('employee_ids', [])
        
        from accounts.models import Employee
        employees = Employee.objects.filter(id__in=employee_ids)
        
        # Remove employees from template
        template.employees.remove(*employees)
        
        return Response({
            'message': f'Removed {employees.count()} employees from template',
            'template': self.get_serializer(template).data
        })
    
    @action(detail=True, methods=['get'])
    def get_assigned_employees(self, request, pk=None):
        """Get all employees assigned to this template"""
        template = self.get_object()
        employees = template.employees.all()
        
        from accounts.serializers import EmployeeSerializer
        serializer = EmployeeSerializer(employees, many=True)
        
        return Response({
            'count': employees.count(),
            'employees': serializer.data
        })


class CSVUploadLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for CSV Upload Logs
    HR/Admin can view upload history
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CSVUploadLogSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return CSVUploadLog.objects.all()
        else:
            return CSVUploadLog.objects.none()


class BiometricAttendanceViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for Biometric Attendance
    Read-only view of raw biometric data
    """
    permission_classes = [IsAuthenticated]
    serializer_class = BiometricAttendanceSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return BiometricAttendance.objects.all()
        else:
            # Employees can see their own biometric records
            if hasattr(user, 'employee_profile'):
                return BiometricAttendance.objects.filter(employee=user.employee_profile)
            return BiometricAttendance.objects.none()


class AttendanceRecordViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Attendance Records
    Supports both CSV upload and manual entry
    """
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return AttendanceRecordCreateSerializer
        return AttendanceRecordSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            return AttendanceRecord.objects.all().select_related('employee', 'created_by')
        else:
            # Employees see only their own attendance
            if hasattr(user, 'employee_profile'):
                return AttendanceRecord.objects.filter(employee=user.employee_profile)
            return AttendanceRecord.objects.none()
    
    def perform_create(self, serializer):
        """Manual attendance entry"""
        serializer.save(
            source='Manual',
            created_by=self.request.user
        )
    
    @action(detail=False, methods=['post'])
    def upload_csv(self, request):
        """
        Upload CSV file from biometric machine
        CSV Format: User ID, Name, Date, First, Last, VerifyMode
        """
        user = request.user
        
        # Check permissions
        if user.role not in ['HR', 'ADMIN'] and not user.is_superuser:
            return Response(
                {'error': 'Only HR and Admin can upload CSV files'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get uploaded file
        if 'file' not in request.FILES:
            return Response(
                {'error': 'No file uploaded'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        csv_file = request.FILES['file']
        
        # Validate file extension
        if not csv_file.name.endswith('.csv'):
            return Response(
                {'error': 'Please upload a CSV file'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create upload log
        upload_log = CSVUploadLog.objects.create(
            uploaded_by=user,
            file_name=csv_file.name,
            status='Processing'
        )
        
        try:
            # Read CSV file
            decoded_file = csv_file.read().decode('utf-8')
            io_string = io.StringIO(decoded_file)
            
            # Read CSV with DictReader, then normalize field names (strip spaces)
            reader = csv.DictReader(io_string)

            # Normalize fieldnames by stripping spaces and BOM (\ufeff)
            def clean_field(field):
                if not field:
                    return field
                # Remove BOM if present
                if field.startswith('\ufeff'):
                    field = field.replace('\ufeff', '')
                return field.strip()
            reader.fieldnames = [clean_field(field) for field in reader.fieldnames]

            # Debug logging: print fieldnames and first row (without skipping any rows)
            import logging
            logger = logging.getLogger('attendance.csv_upload')
            logger.warning(f"CSV Fieldnames: {reader.fieldnames}")
            # Peek at the first row for debug, but process it in the main loop
            import itertools
            reader_iter, reader_iter_copy = itertools.tee(reader)
            try:
                first_row = next(reader_iter_copy)
                logger.warning(f"First CSV Row: {first_row}")
            except StopIteration:
                logger.warning("CSV file is empty after header.")
            # Use reader_iter for the main processing loop
            reader = reader_iter
            
            total_records = 0
            successful_records = 0
            failed_records = 0
            skipped_records = 0
            errors = []

            # Optional filter date (only import rows matching this date)
            filter_date_str = request.data.get('filter_date') if hasattr(request, 'data') else None
            filter_date_obj = None
            if filter_date_str:
                # Accept common formats: YYYY-MM-DD, DD-MM-YY, MM-DD-YYYY, MM/DD/YYYY
                for fmt in ('%Y-%m-%d', '%d-%m-%y', '%m-%d-%Y', '%m/%d/%Y'):
                    try:
                        filter_date_obj = datetime.strptime(filter_date_str, fmt).date()
                        break
                    except ValueError:
                        continue
                if not filter_date_obj:
                    upload_log.status = 'Failed'
                    upload_log.errors = [{'error': f'Invalid filter_date format: {filter_date_str}. Use YYYY-MM-DD, DD-MM-YY, MM-DD-YYYY, or MM/DD/YYYY'}]
                    upload_log.save()
                    return Response({'error': 'Invalid filter_date format. Use YYYY-MM-DD, DD-MM-YY, MM-DD-YYYY, or MM/DD/YYYY.'}, status=status.HTTP_400_BAD_REQUEST)
            
            for row_num, row in enumerate(reader, start=2):  # Start from 2 (header is 1)
                total_records += 1

                try:
                    # Extract data from CSV (headers are now normalized)
                    user_id = row.get('User ID', '').strip()
                    name = row.get('Name', '').strip()
                    date_str = row.get('Date', '').strip()
                    check_in_str = row.get('First', '').strip()
                    check_out_str = row.get('Last', '').strip()
                    verify_mode = row.get('VerifyMode', 'FP').strip()

                    # Deep debug: log repr of key fields for first 5 rows
                    if row_num <= 6:
                        logger.warning(f"Row {row_num} raw values: user_id={repr(user_id)}, date_str={repr(date_str)}, check_in_str={repr(check_in_str)}")

                    # Skip completely empty rows (don't count as failed)
                    if not user_id and not date_str and not check_in_str:
                        total_records -= 1  # Don't count empty rows
                        continue

                    # Validate required fields (for non-empty rows)
                    if not user_id or not date_str or not check_in_str:
                        errors.append({
                            'row': row_num,
                            'user_id': user_id,
                            'error': 'Missing required fields (User ID, Date, or First)'
                        })
                        failed_records += 1
                        continue
                    
                    # Parse date (accept DD-MM-YY, YYYY-MM-DD, MM-DD-YYYY, MM/DD/YYYY)
                    date_obj = None
                    date_parse_errors = []
                    for fmt in ('%d-%m-%y', '%Y-%m-%d', '%m-%d-%Y', '%m/%d/%Y'):
                        try:
                            date_obj = datetime.strptime(date_str, fmt).date()
                            break
                        except ValueError as ve:
                            date_parse_errors.append(str(ve))
                    if not date_obj:
                        errors.append({
                            'row': row_num,
                            'user_id': user_id,
                            'error': f"Invalid date format: {date_str}. Expected DD-MM-YY, YYYY-MM-DD, MM-DD-YYYY, or MM/DD/YYYY"
                        })
                        failed_records += 1
                        continue
                    
                    # Parse check-in time
                    try:
                        check_in_time = datetime.strptime(check_in_str, '%H:%M:%S').time()
                    except ValueError:
                        try:
                            check_in_time = datetime.strptime(check_in_str, '%H:%M').time()
                        except ValueError:
                            errors.append({
                                'row': row_num,
                                'user_id': user_id,
                                'error': f'Invalid check-in time format: {check_in_str}'
                            })
                            failed_records += 1
                            continue
                    
                    # Parse check-out time (optional)
                    check_out_time = None
                    if check_out_str:
                        try:
                            check_out_time = datetime.strptime(check_out_str, '%H:%M:%S').time()
                        except ValueError:
                            try:
                                check_out_time = datetime.strptime(check_out_str, '%H:%M').time()
                            except ValueError:
                                # Ignore invalid check-out time
                                pass
                    
                    # If a filter date is provided, skip rows that don't match
                    if filter_date_obj and date_obj != filter_date_obj:
                        skipped_records += 1
                        # do not create biometric or attendance records for this row
                        continue

                    # Match employee by user_id
                    employee = BiometricAttendance.match_employee_by_code(user_id)
                    
                    if not employee:
                        errors.append({
                            'row': row_num,
                            'user_id': user_id,
                            'error': f'No employee found for user_id {user_id}'
                        })
                        failed_records += 1
                        # Continue to save biometric data even if employee not found
                    
                    # Create BiometricAttendance record
                    biometric_record = BiometricAttendance.objects.create(
                        user_id=user_id,
                        employee=employee,
                        employee_name=name,
                        date=date_obj,
                        check_in_time=check_in_time,
                        check_out_time=check_out_time,
                        verify_mode=verify_mode,
                        upload_batch=upload_log
                    )
                    
                    # If employee found, create/update AttendanceRecord
                    if employee:
                        # Check if attendance already exists
                        attendance, created = AttendanceRecord.objects.get_or_create(
                            employee=employee,
                            date=date_obj,
                            defaults={
                                'attendance_type': 'Present',
                                'source': 'Biometric',
                                'biometric_data': biometric_record,
                                'check_in_time': check_in_time,
                                'check_out_time': check_out_time,
                                'created_by': user
                            }
                        )
                        
                        if not created:
                            # Update existing record
                            attendance.check_in_time = check_in_time
                            attendance.check_out_time = check_out_time
                            attendance.biometric_data = biometric_record
                            attendance.source = 'Biometric'
                            attendance.save()
                        
                        # Mark biometric record as processed
                        biometric_record.is_processed = True
                        biometric_record.save()
                        
                        successful_records += 1
                    
                except Exception as e:
                    errors.append({
                        'row': row_num,
                        'user_id': user_id if 'user_id' in locals() else 'Unknown',
                        'error': str(e)
                    })
                    failed_records += 1
            
            # Update upload log
            upload_log.total_records = total_records
            upload_log.successful_records = successful_records
            upload_log.failed_records = failed_records
            # store skipped rows count in notes
            if skipped_records:
                upload_log.notes = f"Skipped {skipped_records} rows due to filter_date"
            upload_log.errors = errors
            
            if failed_records == 0:
                upload_log.status = 'Success'
            elif successful_records == 0:
                upload_log.status = 'Failed'
            else:
                upload_log.status = 'Partial'
            
            upload_log.save()
            
            return Response({
                'success': True,
                'upload_id': upload_log.id,
                'total_records': total_records,
                'successful': successful_records,
                'failed': failed_records,
                'skipped': skipped_records,
                'errors': errors,
                'status': upload_log.status
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            upload_log.status = 'Failed'
            upload_log.errors = [{'error': str(e)}]
            upload_log.save()
            
            return Response(
                {'error': f'Failed to process CSV: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get attendance summary for current month"""
        user = request.user
        
        # Get date range
        start_date, end_date = AttendanceRecord.get_current_month_range()
        
        # Get attendance records for date range
        if user.role in ['HR', 'ADMIN'] or user.is_superuser:
            # Admin sees all employees
            employee_id = request.query_params.get('employee_id')
            if employee_id:
                queryset = AttendanceRecord.objects.filter(
                    employee_id=employee_id,
                    date__gte=start_date,
                    date__lte=end_date
                )
            else:
                queryset = AttendanceRecord.objects.filter(
                    date__gte=start_date,
                    date__lte=end_date
                )
        else:
            # Employee sees only their own
            queryset = AttendanceRecord.objects.filter(
                employee=user,
                date__gte=start_date,
                date__lte=end_date
            )
        
        # Calculate statistics
        total_working_days = (end_date - start_date).days + 1
        present_days = queryset.filter(attendance_type='Present').count()
        absent_days = queryset.filter(attendance_type='Absent').count()
        leave_days = queryset.filter(attendance_type='Leave').count()
        late_count = queryset.filter(is_late=True).count()
        total_hours = queryset.aggregate(total=Sum('total_hours_worked'))['total'] or 0
        
        summary_data = {
            'total_working_days': total_working_days,
            'present_days': present_days,
            'absent_days': absent_days,
            'leave_days': leave_days,
            'late_count': late_count,
            'total_hours_worked': total_hours
        }
        
        serializer = AttendanceSummarySerializer(summary_data)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def download_sample_csv(self, request):
        """Download sample CSV template"""
        from django.http import HttpResponse
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="attendance_sample.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['User ID', 'Name', 'Date', 'First', 'Last', 'VerifyMode'])
        writer.writerow(['22', 'John Doe', '12-10-25', '09:15:00', '17:30:00', 'FP'])
        writer.writerow(['4', 'Jane Smith', '12-10-25', '08:50:00', '', 'FP'])
        writer.writerow(['25', 'Mike Johnson', '12-10-25', '19:00:00', '03:30:00', 'FP'])
        
        return response
