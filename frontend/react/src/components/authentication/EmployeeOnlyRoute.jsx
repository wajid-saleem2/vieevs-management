import API from '../../api.config';
import AdminDashboard from '../dashboard/AdminDashboard';

/**
 * RoleSwitcher - Shows different content based on user role
 * Employees see the employee dashboard, HR/Admin see admin dashboard
 */
export default function RoleSwitcher({ children, adminComponent = <AdminDashboard /> }) {
  const user = API.getCurrentUser();

  // Check if user is HR, Admin, or PM
  const isHRAdminOrPM = 
    user?.role === 'HR' || 
    user?.role_display === 'Administrator' || 
    user?.role === 'PROJECT_MANAGER' ||
    user?.role === 'PM' ||
    user?.is_superuser;

  // If user is HR/Admin/PM, show admin component
  if (isHRAdminOrPM) {
    return adminComponent;
  }

  // User is a regular employee, show employee component
  return children;
}
