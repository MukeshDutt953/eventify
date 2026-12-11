import { Calendar, Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { formatDate } from '../utils/format';

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const arr = (v) => (Array.isArray(v) ? v : []);
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

const isEmpty = (s) => {
  const c = s.content || {};
  switch (s.type) {
    case 'about':
      return !text(c.text) && arr(c.highlights).length === 0;
    case 'venue':
      return !text(c.address) && !text(c.mapLink) && !text(c.notes);
    case 'contact':
      return !text(c.email) && !text(c.phone) && !text(c.notes);
    default:
      return arr(c.items).length === 0;
  }
};

function Body({ section, theme }) {
  const c = section.content || {};
  const primary = theme.primaryColor;

  switch (section.type) {
    case 'about':
      return (
        <div>
          {text(c.text) && <p className="whitespace-pre-line leading-relaxed">{c.text}</p>}
          {arr(c.highlights).length > 0 && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {arr(c.highlights).map((h, i) => (
                <li key={i} className="flex gap-2">
                  <span style={{ color: primary }}>●</span>
                  {h}
                </li>
              ))}
            </ul>
          )}
        </div>
      );

    case 'details':
      return (
        <div className="grid gap-3 sm:grid-cols-3">
          {arr(c.items).map((it, i) => (
            <div key={i} className="rounded-xl border border-black/10 p-4">
              <p className="text-xs uppercase opacity-60">{it.label}</p>
              <p className="mt-1 font-semibold">{it.value}</p>
            </div>
          ))}
        </div>
      );

    case 'speakers':
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {arr(c.items).map((it, i) => (
            <div key={i} className="rounded-xl border border-black/10 p-4 text-center">
              {safeUrl(it.image) ? (
                <img
                  src={it.image}
                  alt={it.name || ''}
                  className="mx-auto h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <div
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold text-white"
                  style={{ backgroundColor: primary }}
                >
                  {(it.name || '?').charAt(0).toUpperCase()}
                </div>
              )}
              <p className="mt-3 font-semibold">{it.name}</p>
              {text(it.role) && <p className="text-sm opacity-70">{it.role}</p>}
              {text(it.bio) && <p className="mt-2 text-sm opacity-80">{it.bio}</p>}
            </div>
          ))}
        </div>
      );

    case 'schedule':
      return (
        <ol className="space-y-3">
          {arr(c.items).map((it, i) => (
            <li key={i} className="flex gap-4 rounded-xl border border-black/10 p-4">
              <span className="w-24 shrink-0 font-semibold" style={{ color: primary }}>
                {it.time}
              </span>
              <div>
                <p className="font-semibold">{it.title}</p>
                {text(it.description) && (
                  <p className="mt-1 text-sm opacity-80">{it.description}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      );

    case 'sponsors':
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {arr(c.items).map((it, i) => {
            const inner = (
              <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-black/10 p-4 text-center">
                {safeUrl(it.logo) && (
                  <img src={it.logo} alt={it.name || ''} className="h-14 object-contain" />
                )}
                <p className="text-sm font-semibold">{it.name}</p>
              </div>
            );
            return safeUrl(it.website) ? (
              <a key={i} href={it.website} target="_blank" rel="noopener noreferrer">
                {inner}
              </a>
            ) : (
              <div key={i}>{inner}</div>
            );
          })}
        </div>
      );

    case 'venue':
      return (
        <div className="space-y-2">
          {text(c.address) && (
            <p className="flex gap-2 whitespace-pre-line">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: primary }} />
              {c.address}
            </p>
          )}
          {text(c.notes) && <p className="whitespace-pre-line opacity-80">{c.notes}</p>}
          {safeUrl(c.mapLink) && (
            <a
              href={c.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium underline"
              style={{ color: primary }}
            >
              Open in maps <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      );

    case 'faqs':
      return (
        <div className="space-y-2">
          {arr(c.items).map((it, i) => (
            <details key={i} className="rounded-xl border border-black/10 p-4">
              <summary className="cursor-pointer font-semibold">{it.question}</summary>
              <p className="mt-2 whitespace-pre-line text-sm opacity-80">{it.answer}</p>
            </details>
          ))}
        </div>
      );

    case 'contact':
      return (
        <div className="space-y-2">
          {text(c.email) && (
            <p className="flex items-center gap-2">
              <Mail className="h-5 w-5" style={{ color: primary }} />
              <a href={`mailto:${c.email}`} className="underline">
                {c.email}
              </a>
            </p>
          )}
          {text(c.phone) && (
            <p className="flex items-center gap-2">
              <Phone className="h-5 w-5" style={{ color: primary }} />
              <a href={`tel:${c.phone}`} className="underline">
                {c.phone}
              </a>
            </p>
          )}
          {text(c.notes) && <p className="whitespace-pre-line opacity-80">{c.notes}</p>}
        </div>
      );

    default:
      return null;
  }
};

function Hero({ section, event, theme, onRegister }) {
  const c = section.content || {};
  const image = safeUrl(c.bannerImage) || safeUrl(event?.banner);

  return (
    <section className="relative overflow-hidden text-white" style={{ backgroundColor: theme.primaryColor }}>
      {image && (
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      )}
      <div className="relative mx-auto max-w-4xl px-6 py-20 text-center">
        {safeUrl(event?.logo) && (
          <img
            src={event.logo}
            alt=""
            className="mx-auto mb-4 h-16 w-16 rounded-xl bg-white object-contain p-1"
          />
        )}
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          {text(c.heading) || text(section.title) || event?.name}
        </h1>
        {text(c.subheading) && <p className="mt-3 text-lg opacity-90">{c.subheading}</p>}
        {event && (
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm opacity-90">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {formatDate(event.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {event.startTime} - {event.endTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {event.venue}
            </span>
          </div>
        )}
        {onRegister && (
          <button
            type="button"
            onClick={onRegister}
            className="mt-8 rounded-lg bg-white px-6 py-3 font-semibold shadow"
            style={{ color: theme.primaryColor }}
          >
            {text(c.buttonText) || 'Register Now'}
          </button>
        )}
      </div>
    </section>
  );
}

export default function LandingRenderer({ event, landingPage, preview = false, onRegister, children }) {
  const theme = {
    primaryColor: '#4f46e5',
    backgroundColor: '#ffffff',
    textColor: '#111827',
    fontFamily: 'Inter, sans-serif',
    ...(landingPage?.theme || {}),
  };

  const sections = [...(landingPage?.sections || [])]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: theme.fontFamily,
      }}
    >
      {sections.map((s) => {
        if (s.type === 'hero') {
          return (
            <Hero key={s.sectionId} section={s} event={event} theme={theme} onRegister={onRegister} />
          );
        }
        const empty = isEmpty(s);
        if (empty && !preview) return null;
        return (
          <section key={s.sectionId} className="mx-auto max-w-4xl px-6 py-10">
            <h2 className="mb-4 text-2xl font-bold" style={{ color: theme.primaryColor }}>
              {s.title}
            </h2>
            {empty ? (
              <p className="text-sm italic opacity-60">Nothing added to this section yet.</p>
            ) : (
              <Body section={s} theme={theme} />
            )}
          </section>
        );
      })}

      {children && (
        <section id="register" className="mx-auto max-w-4xl px-6 py-10">
          {children}
        </section>
      )}
    </div>
  );
}