import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="catalogue-state"><span className="loading-spinner" /><p>Checking your session...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/dashboard/${user.role}`} replace />;
  return <Outlet />;
}

export default ProtectedRoute;
