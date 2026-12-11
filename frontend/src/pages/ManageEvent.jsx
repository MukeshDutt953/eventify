import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Ban,
  Check,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  FileText,
  Globe,
  LayoutTemplate,
  Lock,
  Pencil,
  RotateCcw,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { downloadBlob } from '../utils/download';
import { formatDate } from '../utils/format';
import WizardSteps from '../components/WizardSteps';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default function ManageEvent() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [formSaved, setFormSaved] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const [ev, form, st] = await Promise.all([
      eventService.getEvent(eventId),
      eventService.getForm(eventId),
      eventService.getEventStats(eventId),
    ]);
    setEvent(ev.event);
    setFormSaved(Boolean(form.form.saved));
    setStats(st.stats);
  }, [eventId]);

  useEffect(() => {
    let active = true;
    load()
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [load]);

  const run = async (key, fn, okMessage) => {
    setBusy(key);
    setError('');
    setMessage('');
    try {
      await fn();
      await load();
      setMessage(okMessage);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const handleExport = async () => {
    setBusy('export');
    setError('');
    try {
      const res = await eventService.exportRegistrations(eventId);
      downloadBlob(res.data, `${event.slug}-participants.csv`);
    } catch {
      setError('Could not export participants. Please try again.');
    } finally {
      setBusy('');
    }
  };

  const handleConfirm = async () => {
    const type = confirm;
    setBusy(type);
    try {
      if (type === 'delete') {
        await eventService.deleteEvent(eventId);
        navigate('/events', { replace: true });
        return;
      }
      await eventService.cancelEvent(eventId);
      await load();
      setMessage('Event cancelled');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy('');
      setConfirm(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/event/${event.slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy. Please copy the link manually.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }
  if (!event) return <Alert type="error">{error || 'Event not found'}</Alert>;

  const hasTickets = stats.perTicket.some((t) => t.isActive && t.capacity > 0);
  const checklist = [
    { label: 'Event details', done: true, to: `/events/${eventId}/edit` },
    { label: 'Landing page saved', done: Boolean(event.landingPage?.saved), to: `/events/${eventId}/landing-page` },
    { label: 'Registration form saved', done: formSaved, to: `/events/${eventId}/registration-form` },
    { label: 'At least one active ticket', done: hasTickets, to: `/events/${eventId}/tickets` },
  ];
  const ready = checklist.every((c) => c.done);
  const publicUrl = `${window.location.origin}/event/${event.slug}`;
  const cancelled = event.status === 'cancelled';
  const maxCount = Math.max(...stats.timeline.map((d) => d.count), 1);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <WizardSteps eventId={eventId} current={5} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{event.name}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {formatDate(event.date)} · {event.startTime} - {event.endTime} · {event.venue}
          </p>
          <div className="mt-2">
            <StatusBadge status={event.status} registrationClosed={event.registrationClosed} />
          </div>
        </div>
        <Link to="/events">
          <Button variant="secondary">Back to events</Button>
        </Link>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{message}</Alert>
      {cancelled && <Alert type="info">This event is cancelled and cannot be published.</Alert>}

      {event.status === 'published' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm">
          <Globe className="h-4 w-4 text-green-700" />
          <span className="break-all font-mono text-green-800">{publicUrl}</span>
          <button onClick={copyLink} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 text-xs font-medium text-gray-700 shadow-sm">
            <Copy className="h-3 w-3" />
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 text-xs font-medium text-gray-700 shadow-sm">
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Publishing checklist</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {checklist.map((c) => (
            <li key={c.label}>
              <Link to={c.to} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-white ${c.done ? 'bg-green-500' : 'bg-gray-300'}`}>
                  {c.done ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                </span>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Total registrations" value={stats.totalRegistrations} />
        <Stat label="Event capacity" value={stats.maxCapacity} />
        <Stat label="Seats remaining" value={stats.seatsRemaining} />
        <Stat label="Ticket categories" value={stats.perTicket.length} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white">
          <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">Registrations per ticket</h2>
          {stats.perTicket.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500">No ticket categories yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2">Ticket</th>
                  <th className="px-4 py-2">Registered</th>
                  <th className="px-4 py-2">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.perTicket.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2">
                      {t.name}
                      {!t.isActive && <span className="ml-2 text-xs text-gray-400">(inactive)</span>}
                    </td>
                    <td className="px-4 py-2">{t.registered} / {t.capacity}</td>
                    <td className="px-4 py-2">{t.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white">
          <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">Registrations over time</h2>
          {stats.timeline.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500">No registrations yet.</p>
          ) : (
            <ul className="space-y-2 p-4">
              {stats.timeline.map((d) => (
                <li key={d.date} className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 text-gray-500">{d.date}</span>
                  <div className="h-4 flex-1 rounded bg-gray-100">
                    <div className="h-4 rounded bg-indigo-500" style={{ width: `${(d.count / maxCount) * 100}%` }} />
                  </div>
                  <span className="w-6 text-right font-medium">{d.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Event actions</h2>
        <div className="flex flex-wrap gap-2">
          <Link to={`/events/${eventId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" />Edit event</Button></Link>
          <Link to={`/events/${eventId}/landing-page`}><Button variant="secondary"><LayoutTemplate className="h-4 w-4" />Edit landing page</Button></Link>
          <Link to={`/events/${eventId}/registration-form`}><Button variant="secondary"><FileText className="h-4 w-4" />Edit form</Button></Link>
          <Link to={`/events/${eventId}/tickets`}><Button variant="secondary"><Ticket className="h-4 w-4" />Manage tickets</Button></Link>
          {event.status === 'published' ? (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="secondary"><ExternalLink className="h-4 w-4" />Preview public page</Button>
            </a>
          ) : (
            <Link to={`/events/${eventId}/landing-page`}>
              <Button variant="secondary"><ExternalLink className="h-4 w-4" />Preview (in builder)</Button>
            </Link>
          )}
          <Link to={`/events/${eventId}/participants`}><Button variant="secondary"><Users className="h-4 w-4" />View participants</Button></Link>
          <Button variant="secondary" onClick={handleExport} loading={busy === 'export'}>
            <Download className="h-4 w-4" />Export CSV
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
          {event.status === 'draft' && (
            <Button
              onClick={() => run('publish', () => eventService.publishEvent(eventId), 'Event published. Your public link is live.')}
              loading={busy === 'publish'}
              disabled={!ready}
              title={ready ? '' : 'Complete the checklist first'}
            >
              <Globe className="h-4 w-4" />Publish
            </Button>
          )}
          {event.status === 'published' && (
            <Button variant="secondary" onClick={() => run('unpublish', () => eventService.unpublishEvent(eventId), 'Event unpublished')} loading={busy === 'unpublish'}>
              <EyeOff className="h-4 w-4" />Unpublish
            </Button>
          )}
          {!cancelled && !event.registrationClosed && (
            <Button variant="secondary" onClick={() => run('close', () => eventService.closeRegistration(eventId), 'Registration closed')} loading={busy === 'close'}>
              <Lock className="h-4 w-4" />Close registration
            </Button>
          )}
          {!cancelled && event.registrationClosed && (
            <Button variant="secondary" onClick={() => run('reopen', () => eventService.reopenRegistration(eventId), 'Registration reopened')} loading={busy === 'reopen'}>
              <RotateCcw className="h-4 w-4" />Reopen registration
            </Button>
          )}
          {!cancelled && (
            <Button variant="secondary" onClick={() => setConfirm('cancel')}>
              <Ban className="h-4 w-4" />Cancel event
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirm('delete')}>
            <Trash2 className="h-4 w-4" />Delete event
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm === 'delete' ? 'Delete this event?' : 'Cancel this event?'}
        message={
          confirm === 'delete'
            ? 'The event, its registrations, tickets and form will be permanently deleted.'
            : 'The event will be cancelled and its public page will stop working. Registrations are kept.'
        }
        confirmLabel={confirm === 'delete' ? 'Delete' : 'Cancel event'}
        loading={Boolean(busy) && busy === confirm}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}