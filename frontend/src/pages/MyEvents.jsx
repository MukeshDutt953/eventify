import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Eye, Pencil, Plus, Search, Settings, Trash2 } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { SelectField } from '../components/ui/Controls';

const eventState = (e) => {
  if (e.status === 'cancelled') return { label: 'Cancelled', cls: 'bg-red-100 text-red-700' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(e.date) < today
    ? { label: 'Past', cls: 'bg-gray-100 text-gray-600' }
    : { label: 'Upcoming', cls: 'bg-blue-100 text-blue-700' };
};

export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', when: '' });
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    eventService
      .getEvents({
        search: debounced || undefined,
        status: filters.status || undefined,
        when: filters.when || undefined,
      })
      .then((data) => {
        if (!active) return;
        setEvents(data.events);
        setError('');
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [debounced, filters.status, filters.when]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await eventService.deleteEvent(toDelete._id);
      setEvents((prev) => prev.filter((e) => e._id !== toDelete._id));
      setToDelete(null);
    } catch (err) {
      setError(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = filters.search || filters.status || filters.when;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My events</h1>
          <p className="text-sm text-gray-500">All events created by your organization.</p>
        </div>
        <Link to="/events/create">
          <Button>
            <Plus className="h-4 w-4" />
            Create event
          </Button>
        </Link>
      </div>

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search by event name"
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <SelectField label="Publication status" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="cancelled">Cancelled</option>
        </SelectField>
        <SelectField label="Date" value={filters.when} onChange={(e) => setFilters((f) => ({ ...f, when: e.target.value }))}>
          <option value="">All dates</option>
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
        </SelectField>
      </div>

      <Alert type="error">{error}</Alert>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8" />
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 font-medium">{hasFilters ? 'No events match your filters' : 'No events yet'}</p>
          <p className="mt-1 text-sm text-gray-500">
            {hasFilters ? 'Try clearing the search or filters.' : 'Create your first event to get started.'}
          </p>
          {!hasFilters && (
            <Link to="/events/create">
              <Button className="mt-4">Create event</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date and location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Publication</th>
                <th className="px-4 py-3">Registrations</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {events.map((e) => {
                const st = eventState(e);
                return (
                  <tr key={e._id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{e.name}</p>
                      <p className="text-xs text-gray-500">/event/{e.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{formatDate(e.date)}</p>
                      <p className="max-w-[200px] truncate text-xs text-gray-500">{e.venue}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={e.status} registrationClosed={e.registrationClosed} />
                    </td>
                    <td className="px-4 py-3">
                      <p>
                        {e.registrationCount} / {e.maxCapacity}
                      </p>
                      <p className="text-xs text-gray-500">Ticket seats: {e.ticketCapacity}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {e.status === 'published' && (
                          <a
                            href={`/event/${e.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                            title="View public page"
                          >
                            <Eye className="h-4 w-4" />
                          </a>
                        )}
                        <Link to={`/events/${e._id}/edit`} className="rounded-lg p-2 text-gray-600 hover:bg-gray-100" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Link to={`/events/${e._id}/manage`} className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50" title="Manage">
                          <Settings className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => setToDelete(e)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this event?"
        message={`"${toDelete?.name}" and all its registrations, tickets and form will be permanently deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}