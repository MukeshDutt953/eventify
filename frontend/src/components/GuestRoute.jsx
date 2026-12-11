import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullPageSpinner } from './ui/Spinner';

export default function GuestRoute() {
  const { org, loading } = useAuth();

  if (loading) return <FullPageSpinner />;
  if (org) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}