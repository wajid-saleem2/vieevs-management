from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

router = DefaultRouter()
router.register(r'users', views.UserViewSet, basename='user')
router.register(r'employees', views.EmployeeViewSet, basename='employee')
router.register(r'banks', views.BankViewSet, basename='bank')

urlpatterns = [
    # Authentication endpoints
    path('login/', views.login_user, name='login'),
    path('logout/', views.logout_user, name='logout'),
    path('token/refresh/', views.refresh_token, name='token-refresh'),
    
    # User endpoints
    path('me/', views.current_user, name='current-user'),
    path('change-password/', views.change_password, name='change-password'),
    
    # Router URLs (includes users and employees)
    path('', include(router.urls)),
]
