import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MyEvents from './pages/MyEvents';
import CreateEvent from './pages/CreateEvent';
import EditEvent from './pages/EditEvent';
import LandingPageBuilder from './pages/LandingPageBuilder';
import RegistrationFormBuilder from './pages/RegistrationFormBuilder';
import TicketManagement from './pages/TicketManagement';
import ManageEvent from './pages/ManageEvent';
import Participants from './pages/Participants';
import EventManagementIndex from './pages/EventManagementIndex';
import Profile from './pages/Profile';
import PublicEvent from './pages/PublicEvent';
import RegistrationConfirmation from './pages/RegistrationConfirmation';

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="text-gray-500">This page does not exist.</p>
      <Link to="/dashboard" className="text-indigo-600 hover:underline">
        Go to dashboard
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<GuestRoute />}>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/events" element={<MyEvents />} />
          <Route path="/events/create" element={<CreateEvent />} />
          <Route path="/events/:eventId/edit" element={<EditEvent />} />
          <Route path="/events/:eventId/landing-page" element={<LandingPageBuilder />} />
          <Route path="/events/:eventId/registration-form" element={<RegistrationFormBuilder />} />
          <Route path="/events/:eventId/tickets" element={<TicketManagement />} />
          <Route path="/events/:eventId/manage" element={<ManageEvent />} />
          <Route path="/events/:eventId/participants" element={<Participants />} />
          <Route path="/event-management" element={<EventManagementIndex />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/event/:slug/confirmation" element={<RegistrationConfirmation />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
