import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import WizardSteps from '../components/WizardSteps';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Spinner from '../components/ui/Spinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { TextAreaField } from '../components/ui/Controls';

const emptyForm = { name: '', description: '', capacity: '', isActive: true };

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default function TicketManagement() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const reload = async () => {
    const data = await eventService.getTickets(eventId);
    setTickets(data.tickets);
    setSummary(data.summary);
  };

  useEffect(() => {
    let active = true;
    Promise.all([eventService.getEvent(eventId), eventService.getTickets(eventId)])
      .then(([ev, t]) => {
        if (!active) return;
        setEvent(ev.event);
        setTickets(t.tickets);
        setSummary(t.summary);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [eventId]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const found = {};
    if (!form.name.trim()) found.name = 'Ticket name is required';
    const cap = Number(form.capacity);
    if (form.capacity === '' || !Number.isInteger(cap) || cap < 0) {
      found.capacity = 'Capacity must be a whole number, 0 or more';
    } else if (event && cap > event.maxCapacity) {
      found.capacity = `Cannot exceed the event capacity (${event.maxCapacity})`;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        capacity: cap,
        isActive: form.isActive,
      };
      if (editingId) await eventService.updateTicket(eventId, editingId, payload);
      else await eventService.createTicket(eventId, payload);
      await reload();
      setSuccess(editingId ? 'Ticket category updated' : 'Ticket category created');
      resetForm();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t) => {
    setEditingId(t._id);
    setForm({
      name: t.name,
      description: t.description || '',
      capacity: String(t.capacity),
      isActive: t.isActive,
    });
    setErrors({});
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleActive = async (t) => {
    setError('');
    try {
      await eventService.updateTicket(eventId, t._id, {
        name: t.name,
        description: t.description || '',
        capacity: t.capacity,
        isActive: !t.isActive,
      });
      await reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await eventService.deleteTicket(eventId, toDelete._id);
      await reload();
      setSuccess('Ticket category deleted');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
      setToDelete(null);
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

  const hasActive = tickets.some((t) => t.isActive && t.capacity > 0);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <WizardSteps eventId={eventId} current={4} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ticket categories</h1>
          <p className="text-sm text-gray-500">{event.name} · all tickets are free</p>
        </div>
        <Button onClick={() => navigate(`/events/${eventId}/manage`)} disabled={tickets.length === 0}>
          Continue
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>

      {summary && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Event capacity" value={summary.eventCapacity} />
          <Stat label="Registered" value={summary.eventRegistrations} />
          <Stat label="Seats remaining" value={summary.eventSeatsRemaining} />
          <Stat label="Total ticket seats" value={summary.totalTicketCapacity} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5" noValidate>
        <h2 className="font-semibold">{editingId ? 'Edit ticket category' : 'Add ticket category'}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ticket name" name="name" value={form.name} onChange={handleChange} error={errors.name} placeholder="General Pass" />
          <Field label="Capacity (seats)" name="capacity" type="number" min="0" value={form.capacity} onChange={handleChange} error={errors.capacity} />
        </div>
        <TextAreaField label="Description (optional)" name="description" rows={2} value={form.description} onChange={handleChange} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            className="h-4 w-4 rounded border-gray-300"
          />
          Active (visitors can choose this ticket)
        </label>
        <div className="flex gap-2">
          <Button type="submit" loading={saving}>
            <Plus className="h-4 w-4" />
            {editingId ? 'Update ticket' : 'Add ticket'}
          </Button>
          {editingId && (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel edit
            </Button>
          )}
        </div>
      </form>

      {tickets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          No ticket categories yet. Add at least one to publish the event.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tickets.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{t.name}</p>
                    {t.description && <p className="text-xs text-gray-500">{t.description}</p>}
                  </td>
                  <td className="px-4 py-3">{t.capacity}</td>
                  <td className="px-4 py-3">{t.registeredCount}</td>
                  <td className="px-4 py-3">{t.availableSeats}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(t)}
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
                      title="Click to change"
                    >
                      {t.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => startEdit(t)} className="rounded-lg p-2 text-gray-600 hover:bg-gray-100" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setToDelete(t)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tickets.length > 0 && !hasActive && (
        <Alert type="info">At least one active ticket with seats is needed before you can publish.</Alert>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete ticket category?"
        message={`"${toDelete?.name}" will be removed. Categories that already have registrations cannot be deleted. Deactivate them instead.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}