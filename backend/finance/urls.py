from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SalaryViewSet, ArrearsViewSet, DeductionViewSet

router = DefaultRouter()
router.register(r'salaries', SalaryViewSet, basename='salary')
router.register(r'arrears', ArrearsViewSet, basename='arrears')
router.register(r'deductions', DeductionViewSet, basename='deduction')

urlpatterns = [
    path('', include(router.urls)),
]
