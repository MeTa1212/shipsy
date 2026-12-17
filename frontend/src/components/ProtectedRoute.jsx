import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

import { getHomeRouteForRole } from '../home';
/**
 * Route guard that enforces authentication and optional role-based access.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  return children;
}
