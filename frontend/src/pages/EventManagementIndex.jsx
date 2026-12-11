import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, Users } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import StatusBadge from '../components/ui/StatusBadge';

export default function EventManagementIndex() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    eventService
      .getEvents()
      .then((d) => active && setEvents(d.events))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Event management</h1>
        <p className="text-sm text-gray-500">Choose an event to publish it, see statistics or view participants.</p>
      </div>
      <Alert type="error">{error}</Alert>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="font-medium">No events yet</p>
          <Link to="/events/create"><Button className="mt-4">Create your first event</Button></Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((e) => (
            <div key={e._id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{e.name}</p>
                  <p className="text-xs text-gray-500">{formatDate(e.date)} · {e.registrationCount}/{e.maxCapacity} registered</p>
                </div>
                <StatusBadge status={e.status} registrationClosed={e.registrationClosed} />
              </div>
              <div className="mt-4 flex gap-2">
                <Link to={`/events/${e._id}/manage`}><Button variant="secondary"><Settings className="h-4 w-4" />Manage</Button></Link>
                <Link to={`/events/${e._id}/participants`}><Button variant="secondary"><Users className="h-4 w-4" />Participants</Button></Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}