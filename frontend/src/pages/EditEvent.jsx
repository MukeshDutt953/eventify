import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import EventForm from '../components/EventForm';
import WizardSteps from '../components/WizardSteps';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { eventToForm, mapServerErrors } from '../utils/eventForm';

export default function EditEvent() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [initial, setInitial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    eventService
      .getEvent(eventId)
      .then((data) => active && setInitial(eventToForm(data.event)))
      .catch((err) => active && setLoadError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleSubmit = async (payload) => {
    setServerError('');
    setFieldErrors({});
    setSaving(true);
    try {
      await eventService.updateEvent(eventId, payload);
      navigate(`/events/${eventId}/manage`);
    } catch (err) {
      setFieldErrors(mapServerErrors(err));
      setServerError(getErrorMessage(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
  if (loadError) return <Alert type="error">{loadError}</Alert>;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <WizardSteps eventId={eventId} current={1} />
      <h1 className="text-2xl font-bold">Edit event</h1>
      <EventForm
        initial={initial}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        loading={saving}
        serverError={serverError}
        serverFieldErrors={fieldErrors}
        cancelTo={`/events/${eventId}/manage`}
      />
    </div>
  );
}