import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

const steps = [
  { n: 1, label: 'Event details', path: (id) => `/events/${id}/edit` },
  { n: 2, label: 'Landing page', path: (id) => `/events/${id}/landing-page` },
  { n: 3, label: 'Registration form', path: (id) => `/events/${id}/registration-form` },
  { n: 4, label: 'Tickets', path: (id) => `/events/${id}/tickets` },
  { n: 5, label: 'Manage & publish', path: (id) => `/events/${id}/manage` },
];

export default function WizardSteps({ eventId, current }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1">
      {steps.map((s) => {
        const done = s.n < current;
        const active = s.n === current;
        const cls = `flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${
          active
            ? 'border-indigo-600 bg-indigo-600 text-white'
            : done
            ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
            : 'border-gray-200 bg-white text-gray-500'
        }`;
        const inner = (
          <>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
              {done ? <Check className="h-3 w-3" /> : s.n}
            </span>
            {s.label}
          </>
        );
        return (
          <li key={s.n}>
            {eventId ? (
              <Link to={s.path(eventId)} className={cls}>
                {inner}
              </Link>
            ) : (
              <span className={cls}>{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}