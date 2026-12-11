import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullPageSpinner } from './ui/Spinner';

export default function ProtectedRoute() {
  const { org, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!org) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}