from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import User, Employee


@receiver(post_save, sender=User)
def create_employee_profile(sender, instance, created, **kwargs):
    """
    Automatically create an Employee profile when a User is created.
    This works for both Django Admin and API user creation.
    
    NOTE: Superusers created via createsuperuser command will NOT get 
    an employee profile automatically. They are admins, not employees.
    """
    if created:
        # Skip creating employee profile for superusers
        if instance.is_superuser:
            return
        
        # Check if employee profile already exists (might be created by serializer)
        if not hasattr(instance, 'employee_profile'):
            Employee.objects.create(user=instance)


@receiver(post_save, sender=User)
def save_employee_profile(sender, instance, **kwargs):
    """
    Save the employee profile when user is saved.
    """
    if hasattr(instance, 'employee_profile'):
        instance.employee_profile.save()
