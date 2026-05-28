import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';

function ProtectedRoute({ children }) {
  const { token, user, isAuthenticated, hasHydrated, authChecked } = useAuthStore();
  const location = useLocation();

  if (!hasHydrated || !authChecked) {
    return <div className="p-6">Loading...</div>;
  }

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;