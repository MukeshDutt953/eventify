import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUp, Lock, Plus, Save, Trash2 } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import WizardSteps from '../components/WizardSteps';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Spinner from '../components/ui/Spinner';
import { SelectField, TextAreaField } from '../components/ui/Controls';

const TYPE_OPTIONS = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
];
const OPTION_TYPES = ['dropdown', 'radio', 'checkbox'];
const NO_PLACEHOLDER = ['dropdown', 'radio', 'checkbox', 'date'];
const LOCKED = ['fullName', 'email'];

const QUICK = [
  { label: 'College / University', type: 'text' },
  { label: 'Course / Branch', type: 'text' },
  { label: 'Year of Study', type: 'dropdown', options: ['1st Year', '2nd Year', '3rd Year', '4th Year'] },
  { label: 'Company', type: 'text' },
  { label: 'Designation', type: 'text' },
  { label: 'Age', type: 'number' },
  { label: 'Gender', type: 'radio', options: ['Male', 'Female', 'Other'] },
  { label: 'Address', type: 'textarea' },
];

let counter = 0;
const nextKey = () => {
  counter += 1;
  return `k${counter}`;
};

const toLocal = (f) => ({
  key: nextKey(),
  fieldId: f.fieldId,
  label: f.label,
  type: f.type,
  required: Boolean(f.required),
  placeholder: f.placeholder || '',
  optionsText: (f.options || []).join('\n'),
});

const parseOptions = (text) =>
  [...new Set(text.split('\n').map((o) => o.trim()).filter(Boolean))];

const swap = (list, i, j) => {
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
};

export default function RegistrationFormBuilder() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dirty, setDirty] = useState(false);
  const [savedOnServer, setSavedOnServer] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([eventService.getEvent(eventId), eventService.getForm(eventId)])
      .then(([ev, form]) => {
        if (!active) return;
        setEvent(ev.event);
        setFields(form.form.fields.map(toLocal));
        setSavedOnServer(Boolean(form.form.saved));
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [eventId]);

  const change = (fn) => {
    setFields(fn);
    setDirty(true);
    setSuccess('');
  };

  const update = (key, patch) =>
    change((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));

  const addField = (preset) =>
    change((prev) => [
      ...prev,
      {
        key: nextKey(),
        label: preset?.label || '',
        type: preset?.type || 'text',
        required: false,
        placeholder: '',
        optionsText: (preset?.options || []).join('\n'),
      },
    ]);

  const handleSave = async () => {
    setError('');
    setSuccess('');

    for (let i = 0; i < fields.length; i += 1) {
      const f = fields[i];
      if (!f.label.trim()) {
        setError(`Field ${i + 1} needs a label`);
        return;
      }
      if (OPTION_TYPES.includes(f.type) && parseOptions(f.optionsText).length === 0) {
        setError(`"${f.label}" needs at least one option (one per line)`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = fields.map((f) => ({
        ...(f.fieldId ? { fieldId: f.fieldId } : {}),
        label: f.label.trim(),
        type: f.type,
        required: f.required,
        placeholder: f.placeholder,
        options: OPTION_TYPES.includes(f.type) ? parseOptions(f.optionsText) : [],
      }));
      const data = await eventService.saveForm(eventId, payload);
      setFields(data.form.fields.map(toLocal));
      setDirty(false);
      setSavedOnServer(true);
      setSuccess('Registration form saved');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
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

  const existingLabels = fields.map((f) => f.label.trim().toLowerCase());

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <WizardSteps eventId={eventId} current={3} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Registration form builder</h1>
          <p className="text-sm text-gray-500">{event.name}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSave} loading={saving} disabled={!dirty && savedOnServer}>
            <Save className="h-4 w-4" />
            Save
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate(`/events/${eventId}/tickets`)}
            disabled={!savedOnServer || dirty}
            title={!savedOnServer || dirty ? 'Save the form first' : ''}
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>
      {dirty && <Alert type="info">You have unsaved changes.</Alert>}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => {
            const used = existingLabels.includes(q.label.toLowerCase());
            return (
              <button
                key={q.label}
                type="button"
                disabled={used}
                onClick={() => addField(q)}
                className="rounded-full border border-gray-300 px-3 py-1 text-xs hover:bg-gray-50 disabled:opacity-40"
              >
                + {q.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {fields.map((f, i) => {
          const locked = LOCKED.includes(f.fieldId);
          return (
            <div key={f.key} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  Field {i + 1}
                  {locked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-600">
                      <Lock className="h-3 w-3" /> Always required
                    </span>
                  )}
                </p>
                <div className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => change((p) => swap(p, i, i - 1))} className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" disabled={i === fields.length - 1} onClick={() => change((p) => swap(p, i, i + 1))} className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  {!locked && (
                    <button type="button" onClick={() => change((p) => p.filter((x) => x.key !== f.key))} className="rounded p-1 text-red-600 hover:bg-red-50" aria-label="Delete field">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Label" value={f.label} onChange={(e) => update(f.key, { label: e.target.value })} />
                <SelectField label="Field type" value={f.type} disabled={locked} onChange={(e) => update(f.key, { type: e.target.value })}>
                  {TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </SelectField>
              </div>

              {!NO_PLACEHOLDER.includes(f.type) && (
                <Field label="Placeholder (optional)" value={f.placeholder} onChange={(e) => update(f.key, { placeholder: e.target.value })} />
              )}

              {OPTION_TYPES.includes(f.type) && (
                <TextAreaField
                  label="Options (one per line)"
                  rows={4}
                  value={f.optionsText}
                  onChange={(e) => update(f.key, { optionsText: e.target.value })}
                  hint="Each line becomes one choice."
                />
              )}

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.required}
                  disabled={locked}
                  onChange={(e) => update(f.key, { required: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                Mandatory field
              </label>
            </div>
          );
        })}
      </div>

      <Button type="button" variant="secondary" onClick={() => addField()}>
        <Plus className="h-4 w-4" />
        Add custom field
      </Button>
    </div>
  );
}