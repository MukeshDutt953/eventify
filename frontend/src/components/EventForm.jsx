import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from './ui/Field';
import Button from './ui/Button';
import Alert from './ui/Alert';
import { SelectField, TextAreaField } from './ui/Controls';
import ImageUpload from './ImageUpload';
import { validateEvent, toPayload } from '../utils/eventForm';

const CATEGORIES = ['Technology', 'Cultural', 'Sports', 'Workshop', 'Seminar', 'Hackathon', 'Other'];

export default function EventForm({
  initial,
  onSubmit,
  submitLabel,
  loading,
  serverError,
  serverFieldErrors = {},
  cancelTo = '/events',
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const set = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };
  const onChange = (e) => set(e.target.name, e.target.value);
  const err = (name) => errors[name] || serverFieldErrors[name];

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateEvent(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    onSubmit(toPayload(values));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Alert type="error">{serverError}</Alert>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold">Basic details</h2>
        <Field label="Event name" name="name" value={values.name} onChange={onChange} error={err('name')} placeholder="Tech Fest 2027" />
        <TextAreaField label="Description" name="description" value={values.description} onChange={onChange} error={err('description')} rows={4} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" name="category" list="event-categories" value={values.category} onChange={onChange} error={err('category')} placeholder="Technology" />
          <datalist id="event-categories">
            {CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <SelectField label="Event type" name="eventType" value={values.eventType} onChange={onChange} error={err('eventType')}>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
          </SelectField>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Event date" name="date" type="date" value={values.date} onChange={onChange} error={err('date')} />
          <Field label="Start time" name="startTime" type="time" value={values.startTime} onChange={onChange} error={err('startTime')} />
          <Field label="End time" name="endTime" type="time" value={values.endTime} onChange={onChange} error={err('endTime')} />
        </div>
        <Field
          label={values.eventType === 'online' ? 'Platform / meeting link' : 'Venue / address'}
          name="venue"
          value={values.venue}
          onChange={onChange}
          error={err('venue')}
          placeholder={values.eventType === 'online' ? 'Google Meet link' : 'Main Auditorium, ABC College'}
        />
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold">Organizer and contact</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Organizer name" name="organizerName" value={values.organizerName} onChange={onChange} error={err('organizerName')} />
          <Field label="Contact email" name="contactEmail" type="email" value={values.contactEmail} onChange={onChange} error={err('contactEmail')} />
          <Field label="Contact phone" name="contactPhone" type="tel" value={values.contactPhone} onChange={onChange} error={err('contactPhone')} />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold">Registration window and capacity</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Registration starts" name="registrationStart" type="date" value={values.registrationStart} onChange={onChange} error={err('registrationStart')} />
          <Field label="Registration ends" name="registrationEnd" type="date" value={values.registrationEnd} onChange={onChange} error={err('registrationEnd')} />
          <Field label="Maximum event capacity" name="maxCapacity" type="number" min="1" value={values.maxCapacity} onChange={onChange} error={err('maxCapacity')} />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold">Images</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <ImageUpload label="Event banner" value={values.banner} onChange={(v) => set('banner', v)} />
          <ImageUpload label="Event logo" value={values.logo} onChange={(v) => set('logo', v)} />
        </div>
        {(err('banner') || err('logo')) && (
          <p className="text-xs text-red-600">{err('banner') || err('logo')}</p>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <Link to={cancelTo}>
          <Button type="button" variant="secondary">
            Cancel
          </Button>
        </Link>
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}