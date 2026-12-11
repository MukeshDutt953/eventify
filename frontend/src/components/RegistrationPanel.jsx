import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import DynamicForm from './DynamicForm';
import { registerForEvent } from '../services/publicService';
import { getErrorMessage } from '../services/api';
import { cleanAnswers, validateAnswers } from '../utils/validateAnswers';

export default function RegistrationPanel({ slug, data, reload }) {
  const navigate = useNavigate();
  const { form, tickets, registration, event } = data;
  const primary = data.landingPage?.theme?.primaryColor || '#4f46e5';

  const [ticketId, setTicketId] = useState('');
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const setValue = (fieldId, value) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setErrors((prev) => ({ ...prev, [fieldId]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const found = validateAnswers(form.fields, values);
    if (!ticketId) found.__ticket = 'Please select a ticket category';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await registerForEvent(slug, {
        ticketCategoryId: ticketId,
        answers: cleanAnswers(form.fields, values),
      });
      navigate(`/event/${slug}/confirmation`, { state: { registration: res.registration } });
    } catch (err) {
      setServerError(getErrorMessage(err));
      reload(); // refresh seat counts, in case someone else took the last seat
    } finally {
      setLoading(false);
    }
  };

  const shell = 'rounded-2xl bg-white p-6 text-gray-900 shadow-lg';

  if (!registration.open) {
    return (
      <div className={shell}>
        <h2 className="text-2xl font-bold">Registration</h2>
        <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {registration.message}
        </p>
      </div>
    );
  }

  if (tickets.length === 0 || form.fields.length === 0) {
    return (
      <div className={shell}>
        <h2 className="text-2xl font-bold">Registration</h2>
        <p className="mt-3 text-sm text-gray-600">Registration is not available right now.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={shell} noValidate>
      <h2 className="text-2xl font-bold">Register now</h2>
      <p className="mt-1 text-sm text-gray-500">
        Free registration · {event.seatsRemaining} seats left in total
      </p>

      {serverError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {serverError}
        </div>
      )}

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-gray-700">
          Choose a ticket <span className="text-red-500">*</span>
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {tickets.map((t) => (
            <label
              key={t.id}
              className={`rounded-xl border p-4 text-sm ${
                t.soldOut ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
              } ${ticketId === t.id ? 'border-2' : 'border-gray-300'}`}
              style={ticketId === t.id ? { borderColor: primary } : undefined}
            >
              <span className="flex items-start gap-2">
                <input
                  type="radio"
                  name="ticket"
                  disabled={t.soldOut}
                  checked={ticketId === t.id}
                  onChange={() => {
                    setTicketId(t.id);
                    setErrors((p) => ({ ...p, __ticket: '' }));
                  }}
                  className="mt-1"
                />
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  {t.description && <span className="block text-gray-500">{t.description}</span>}
                  <span className={`mt-1 block text-xs ${t.soldOut ? 'text-red-600' : 'text-gray-600'}`}>
                    {t.soldOut ? 'Sold out' : `${t.availableSeats} seats left`}
                  </span>
                </span>
              </span>
            </label>
          ))}
        </div>
        {errors.__ticket && <p className="mt-1 text-xs text-red-600">{errors.__ticket}</p>}
      </div>

      <div className="mt-6">
        <DynamicForm fields={form.fields} values={values} errors={errors} onChange={setValue} />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-60"
        style={{ backgroundColor: primary }}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Complete registration
      </button>
    </form>
  );
}