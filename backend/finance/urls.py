from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SalaryCalculationViewSet, SalaryPaymentViewSet

router = DefaultRouter()
router.register(r'salary-calculations', SalaryCalculationViewSet, basename='salary-calculation')
router.register(r'salary-payments', SalaryPaymentViewSet, basename='salary-payment')

urlpatterns = [
    path('', include(router.urls)),
]
