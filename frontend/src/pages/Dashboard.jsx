import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CalendarDays, Clock, Globe, Pencil, Plus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as dashboardService from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { formatDate, formatDateTime } from '../utils/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import StatusBadge from '../components/ui/StatusBadge';

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <Icon className="h-4 w-4 text-indigo-600" />
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

function EventList({ title, events, empty }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">{title}</h2>
      {events.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {events.map((e) => (
            <li key={e._id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <Link
                  to={`/events/${e._id}/manage`}
                  className="block truncate text-sm font-medium hover:text-indigo-600"
                >
                  {e.name}
                </Link>
                <p className="text-xs text-gray-500">
                  {formatDate(e.date)} · {e.registrationCount}/{e.maxCapacity} registered
                </p>
              </div>
              <StatusBadge status={e.status} registrationClosed={e.registrationClosed} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { org } = useAuth();
  const [data, setData] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([dashboardService.getStats(), dashboardService.getRecentRegistrations(8)])
      .then(([stats, regs]) => {
        if (!active) return;
        setData(stats);
        setRegistrations(regs.registrations);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) return <Alert type="error">{error}</Alert>;

  const { stats, upcomingEvents, recentEvents } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {org?.name}</h1>
          <p className="text-sm text-gray-500">Here is what is happening with your events.</p>
        </div>
        <Link to="/events/create">
          <Button>
            <Plus className="h-4 w-4" />
            Create new event
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total events" value={stats.totalEvents} icon={CalendarDays} />
        <StatCard label="Active events" value={stats.activeEvents} icon={Activity} />
        <StatCard label="Draft events" value={stats.draftEvents} icon={Pencil} />
        <StatCard label="Published events" value={stats.publishedEvents} icon={Globe} />
        <StatCard label="Upcoming events" value={stats.upcomingEvents} icon={Clock} />
        <StatCard label="Total registrations" value={stats.totalRegistrations} icon={Users} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventList
          title="Upcoming events"
          events={upcomingEvents}
          empty="No upcoming events yet."
        />
        <EventList
          title="Recently created"
          events={recentEvents}
          empty="You have not created any events yet."
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">
          Recent registrations
        </h2>
        {registrations.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-500">
            No registrations yet. Publish an event and share its link.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2">Participant</th>
                  <th className="px-4 py-2">Event</th>
                  <th className="px-4 py-2">Ticket</th>
                  <th className="px-4 py-2">Registration ID</th>
                  <th className="px-4 py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {registrations.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-2">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-gray-500">{r.email}</p>
                    </td>
                    <td className="px-4 py-2">{r.event?.name || '-'}</td>
                    <td className="px-4 py-2">{r.ticketCategory?.name || '-'}</td>
                    <td className="px-4 py-2 font-mono text-xs">{r.registrationId}</td>
                    <td className="px-4 py-2">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}