import { Navigate } from 'react-router-dom';
import API from '../../api.config';

export default function ProtectedRoute({ children }) {
  const isAuthenticated = API.isAuthenticated();
  const user = API.getUser();

  if (!isAuthenticated) {
    // User not logged in, redirect to login
    return <Navigate to="/" replace />;
  }

  // Check if profile needs to be completed
  if (user && !user.is_profile_completed && user.role) {
    // User hasn't completed profile, redirect to complete profile
    const currentPath = window.location.pathname;
    if (currentPath !== '/complete-profile') {
      return <Navigate to="/complete-profile" replace />;
    }
  }

  // User is authenticated, render the protected component
  return children;
}
