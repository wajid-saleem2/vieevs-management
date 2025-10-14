import { Navigate } from 'react-router-dom';
import API from '../../api.config';

export default function ProtectedRoute({ children, requireProfileCompletion = true }) {
  const isAuthenticated = API.isAuthenticated();
  const user = API.getCurrentUser();

  // Check 1: User must be authenticated
  if (!isAuthenticated) {
    // User not logged in, redirect to login
    return <Navigate to="/" replace />;
  }

  // Check 2: Profile completion (only if required)
  if (requireProfileCompletion) {
    // Check if user has a role (not admin/superuser) and profile is incomplete
    if (user && !user.is_profile_completed && user.role) {
      // User hasn't completed profile, redirect to complete profile page
      return <Navigate to="/complete-profile" replace />;
    }
  }

  // All checks passed, render the protected component
  return children;
}
