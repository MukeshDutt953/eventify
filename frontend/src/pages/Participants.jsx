import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Eye, Search, Users, X } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { downloadBlob } from '../utils/download';
import { formatDateTime } from '../utils/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { SelectField } from '../components/ui/Controls';

const show = (v) => {
  if (Array.isArray(v)) return v.join(', ') || '-';
  if (v === undefined || v === null || v === '') return '-';
  return String(v);
};

function DetailModal({ eventId, registrationId, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    eventService
      .getRegistration(eventId, registrationId)
      .then((d) => active && setData(d))
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [eventId, registrationId]);

  const r = data?.registration;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Participant details</h3>
          <button onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {error && <Alert type="error">{error}</Alert>}
        {!data && !error && (
          <div className="flex justify-center py-10"><Spinner className="h-8 w-8" /></div>
        )}
        {r && (
          <dl className="divide-y divide-gray-100 text-sm">
            {[
              ['Registration ID', r.registrationId],
              ['Name', r.name],
              ['Email', r.email],
              ['Phone', r.phone],
              ['Ticket category', r.ticketCategory?.name],
              ['Status', r.status],
              ['Registered at', formatDateTime(r.createdAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2">
                <dt className="text-gray-500">{k}</dt>
                <dd className="break-all text-right font-medium">{show(v)}</dd>
              </div>
            ))}
            {data.fields
              .filter((f) => !['fullName', 'email', 'phone'].includes(f.fieldId))
              .map((f) => (
                <div key={f.fieldId} className="flex justify-between gap-4 py-2">
                  <dt className="text-gray-500">{f.label}</dt>
                  <dd className="break-all text-right font-medium">{show(r.answers?.[f.fieldId])}</dd>
                </div>
              ))}
          </dl>
        )}
      </div>
    </div>
  );
}

export default function Participants() {
  const { eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', ticket: '', from: '', to: '' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([eventService.getEvent(eventId), eventService.getTickets(eventId)])
      .then(([ev, t]) => {
        if (!active) return;
        setEvent(ev.event);
        setTickets(t.tickets);
      })
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [eventId]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(filters.search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  const params = {
    search: debouncedSearch || undefined,
    ticket: filters.ticket || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    eventService
      .getRegistrations(eventId, { ...params, page, limit: 10 })
      .then((data) => {
        if (!active) return;
        setRows(data.registrations);
        setPagination(data.pagination);
        setError('');
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, debouncedSearch, filters.ticket, filters.from, filters.to, page]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    if (name !== 'search') setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await eventService.exportRegistrations(eventId, params);
      downloadBlob(res.data, `${event?.slug || 'event'}-participants.csv`);
    } catch {
      setError('Could not export participants. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = debouncedSearch || filters.ticket || filters.from || filters.to;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Participants</h1>
          <p className="text-sm text-gray-500">
            {event?.name} · {pagination.total} {pagination.total === 1 ? 'participant' : 'participants'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/events/${eventId}/manage`}><Button variant="secondary">Back to event</Button></Link>
          <Button onClick={handleExport} loading={exporting}>
            <Download className="h-4 w-4" />Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              placeholder="Name, email or phone"
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <SelectField label="Ticket category" value={filters.ticket} onChange={(e) => setFilter('ticket', e.target.value)}>
          <option value="">All tickets</option>
          {tickets.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </SelectField>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Registered from</label>
          <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Registered until</label>
          <input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>

      <Alert type="error">{error}</Alert>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 font-medium">{hasFilters ? 'No participants match your filters' : 'No registrations yet'}</p>
          <p className="mt-1 text-sm text-gray-500">
            {hasFilters ? 'Try clearing the search or filters.' : 'Share the public link to start receiving registrations.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Registration ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3 font-mono text-xs">{r.registrationId}</td>
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3">{r.email}</td>
                  <td className="px-4 py-3">{r.phone || '-'}</td>
                  <td className="px-4 py-3">{r.ticketCategory?.name || '-'}</td>
                  <td className="px-4 py-3">{formatDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium capitalize text-green-700">{r.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected(r.registrationId)} className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50" title="View details">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Page {pagination.page} of {pagination.pages}</p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {selected && (
        <DetailModal eventId={eventId} registrationId={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}