import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EventForm from '../components/EventForm';
import WizardSteps from '../components/WizardSteps';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { emptyEvent, mapServerErrors } from '../utils/eventForm';

export default function CreateEvent() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (payload) => {
    setServerError('');
    setFieldErrors({});
    setLoading(true);
    try {
      const data = await eventService.createEvent(payload);
      navigate(`/events/${data.eventId}/landing-page`);
    } catch (err) {
      setFieldErrors(mapServerErrors(err));
      setServerError(getErrorMessage(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <WizardSteps current={1} />
      <div>
        <h1 className="text-2xl font-bold">Create event</h1>
        <p className="text-sm text-gray-500">
          Fill in the basics. Next you will design the landing page.
        </p>
      </div>
      <EventForm
        initial={emptyEvent}
        onSubmit={handleSubmit}
        submitLabel="Save and continue"
        loading={loading}
        serverError={serverError}
        serverFieldErrors={fieldErrors}
      />
    </div>
  );
}