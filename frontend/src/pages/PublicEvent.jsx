import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LandingRenderer from '../components/LandingRenderer';
import RegistrationPanel from '../components/RegistrationPanel';
import Spinner from '../components/ui/Spinner';
import { getPublicEvent } from '../services/publicService';
import { getErrorMessage } from '../services/api';

export default function PublicEvent() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const d = await getPublicEvent(slug);
      setData(d);
      setNotFound(false);
      setError('');
    } catch (err) {
      if (err.response?.status === 404) setNotFound(true);
      else setError(getErrorMessage(err));
    }
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    if (data?.event?.name) document.title = data.event.name;
  }, [data]);

  const scrollToRegister = () =>
    document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (notFound || error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-3xl font-bold">{notFound ? 'Event not found' : 'Something went wrong'}</h1>
        <p className="text-gray-500">
          {notFound
            ? 'This event does not exist or is not published.'
            : error}
        </p>
        <Link to="/login" className="text-sm text-indigo-600 hover:underline">
          Organizer login
        </Link>
      </div>
    );
  }

  const { event, organization, landingPage } = data;
  const theme = landingPage?.theme || {};
  const hasHero = (landingPage?.sections || []).some((s) => s.type === 'hero');
  const primary = theme.primaryColor || '#4f46e5';

  return (
    <div style={{ backgroundColor: theme.backgroundColor || '#fff' }} className="min-h-screen">
      {!hasHero && (
        <div
          className="flex items-center justify-between px-6 py-4 text-white"
          style={{ backgroundColor: primary }}
        >
          <span className="font-bold">{event.name}</span>
          <button
            onClick={scrollToRegister}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold"
            style={{ color: primary }}
          >
            Register Now
          </button>
        </div>
      )}

      <LandingRenderer event={event} landingPage={landingPage} onRegister={scrollToRegister}>
        <RegistrationPanel slug={slug} data={data} reload={load} />
      </LandingRenderer>

      <footer
        className="px-6 py-8 text-center text-sm"
        style={{ color: theme.textColor || '#111827', opacity: 0.7 }}
      >
        Organized by {organization?.name || event.organizerName} · Powered by Eventify
      </footer>
    </div>
  );
}