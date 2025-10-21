from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    EmployeeWorkingHoursViewSet,
    CSVUploadLogViewSet,
    BiometricAttendanceViewSet,
    AttendanceRecordViewSet
)

router = DefaultRouter()
router.register(r'working-hours', EmployeeWorkingHoursViewSet, basename='working-hours')
router.register(r'upload-logs', CSVUploadLogViewSet, basename='upload-logs')
router.register(r'biometric', BiometricAttendanceViewSet, basename='biometric')
router.register(r'records', AttendanceRecordViewSet, basename='records')

urlpatterns = [
    path('', include(router.urls)),
]
