from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AttendanceViewSet, WorkingHoursViewSet

router = DefaultRouter()
router.register(r'attendance', AttendanceViewSet, basename='attendance')
router.register(r'working-hours', WorkingHoursViewSet, basename='working-hours')

urlpatterns = [
    path('', include(router.urls)),
]
