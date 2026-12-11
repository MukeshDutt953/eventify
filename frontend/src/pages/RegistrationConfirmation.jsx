import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import { formatDateTime } from '../utils/format';

export default function RegistrationConfirmation() {
  const { slug } = useParams();
  const { state } = useLocation();
  const reg = state?.registration;

  if (!reg) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-2xl font-bold">No registration to show</h1>
        <p className="text-gray-500">Your registration details are shown only right after you register.</p>
        <Link to={`/event/${slug}`} className="text-indigo-600 hover:underline">
          Back to the event page
        </Link>
      </div>
    );
  }

  const rows = [
    ['Participant', reg.name],
    ['Email', reg.email],
    ['Event', reg.eventName],
    ['Ticket category', reg.ticketCategory],
    ['Registration status', reg.status],
    ['Registered at', formatDateTime(reg.registeredAt)],
  ];

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
        <h1 className="mt-4 text-2xl font-bold">You are registered!</h1>
        <p className="mt-1 text-sm text-gray-500">Please keep your registration ID safe.</p>

        <div className="mt-5 rounded-xl bg-indigo-50 px-4 py-4">
          <p className="text-xs uppercase text-indigo-600">Registration ID</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-indigo-700">
            {reg.registrationId}
          </p>
        </div>

        <dl className="mt-5 divide-y divide-gray-100 text-left text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2">
              <dt className="text-gray-500">{k}</dt>
              <dd className="break-all text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-5 text-xs text-gray-500">
          A confirmation email is being sent to {reg.email}.
        </p>

        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <Link
            to={`/event/${slug}`}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Back to event
          </Link>
        </div>
      </div>
    </div>
  );
}