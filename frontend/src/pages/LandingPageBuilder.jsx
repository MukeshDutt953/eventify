import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import * as eventService from '../services/eventService';
import { getErrorMessage } from '../services/api';
import WizardSteps from '../components/WizardSteps';
import SectionEditor from '../components/SectionEditor';
import LandingRenderer from '../components/LandingRenderer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { SelectField } from '../components/ui/Controls';
import {
  FONT_OPTIONS,
  SECTION_SCHEMA,
  SECTION_TYPES,
  emptyContent,
  newId,
} from '../utils/sectionSchema';

const DEFAULT_THEME = {
  primaryColor: '#4f46e5',
  backgroundColor: '#ffffff',
  textColor: '#111827',
  fontFamily: 'Inter, sans-serif',
};

const swap = (list, i, j) => {
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
};

export default function LandingPageBuilder() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [sections, setSections] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [addType, setAddType] = useState('speakers');
  const [preview, setPreview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dirty, setDirty] = useState(false);
  const [savedOnServer, setSavedOnServer] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([eventService.getEvent(eventId), eventService.getLandingPage(eventId)])
      .then(([ev, lp]) => {
        if (!active) return;
        setEvent(ev.event);
        setTheme({ ...DEFAULT_THEME, ...(lp.landingPage.theme || {}) });
        setSections(lp.landingPage.sections);
        setSelectedId(lp.landingPage.sections[0]?.sectionId || null);
        setSavedOnServer(Boolean(lp.landingPage.saved));
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [eventId]);

  // Warn before leaving the browser tab with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const change = (fn) => {
    setSections(fn);
    setDirty(true);
    setSuccess('');
  };

  const updateSection = (id, patch) =>
    change((prev) => prev.map((s) => (s.sectionId === id ? { ...s, ...patch } : s)));

  const updateContent = (id, key, value) =>
    change((prev) =>
      prev.map((s) =>
        s.sectionId === id ? { ...s, content: { ...(s.content || {}), [key]: value } } : s
      )
    );

  const move = (index, dir) =>
    change((prev) => {
      const j = index + dir;
      if (j < 0 || j >= prev.length) return prev;
      return swap(prev, index, j);
    });

  const removeSection = (id) => {
    if (!window.confirm('Delete this section?')) return;
    change((prev) => prev.filter((s) => s.sectionId !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const addSection = () => {
    const section = {
      sectionId: newId(),
      type: addType,
      title: SECTION_SCHEMA[addType].label,
      enabled: true,
      order: sections.length,
      content: emptyContent(addType),
    };
    change((prev) => [...prev, section]);
    setSelectedId(section.sectionId);
  };

  const setThemeValue = (key, value) => {
    setTheme((t) => ({ ...t, [key]: value }));
    setDirty(true);
    setSuccess('');
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    if (!sections.some((s) => s.enabled)) {
      setError('At least one section must be enabled');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        theme,
        sections: sections.map((s) => ({
          sectionId: s.sectionId,
          type: s.type,
          title: s.title,
          enabled: s.enabled,
          content: s.content,
        })),
      };
      const data = await eventService.saveLandingPage(eventId, payload);
      const saved = [...data.landingPage.sections].sort((a, b) => a.order - b.order);
      setSections(saved);
      setTheme({ ...DEFAULT_THEME, ...data.landingPage.theme });
      setDirty(false);
      setSavedOnServer(true);
      setSuccess('Landing page saved');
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

  const selected = sections.find((s) => s.sectionId === selectedId);

  return (
    <div className="space-y-5">
      <WizardSteps eventId={eventId} current={2} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Landing page builder</h1>
          <p className="text-sm text-gray-500">{event.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setPreview((p) => !p)}>
            {preview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {preview ? 'Back to editor' : 'Preview'}
          </Button>
          <Button onClick={handleSave} loading={saving} disabled={!dirty && savedOnServer}>
            <Save className="h-4 w-4" />
            Save
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate(`/events/${eventId}/registration-form`)}
            disabled={!savedOnServer || dirty}
            title={!savedOnServer || dirty ? 'Save the landing page first' : ''}
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>
      {dirty && <Alert type="info">You have unsaved changes.</Alert>}

      {preview ? (
        <div className="overflow-hidden rounded-xl border border-gray-300">
          <LandingRenderer
            event={event}
            preview
            onRegister={() => {}}
            landingPage={{
              theme,
              sections: sections.map((s, i) => ({ ...s, order: i })),
            }}
          >
            <div className="rounded-xl border border-dashed border-gray-400 p-8 text-center text-sm opacity-70">
              The registration form and ticket choices appear here on the public page.
            </div>
          </LandingRenderer>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5">
            <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="font-semibold">Page appearance</h2>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ['primaryColor', 'Primary'],
                  ['backgroundColor', 'Background'],
                  ['textColor', 'Text'],
                ].map(([key, label]) => (
                  <label key={key} className="text-xs font-medium text-gray-700">
                    {label}
                    <input
                      type="color"
                      value={theme[key]}
                      onChange={(e) => setThemeValue(key, e.target.value)}
                      className="mt-1 h-9 w-full cursor-pointer rounded border border-gray-300"
                    />
                  </label>
                ))}
              </div>
              <SelectField label="Font" value={theme.fontFamily} onChange={(e) => setThemeValue('fontFamily', e.target.value)}>
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white">
              <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">Sections</h2>
              <ul className="divide-y divide-gray-100">
                {sections.map((s, i) => (
                  <li
                    key={s.sectionId}
                    className={`flex items-center gap-1 px-2 py-2 ${selectedId === s.sectionId ? 'bg-indigo-50' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.sectionId)}
                      className={`min-w-0 flex-1 truncate px-2 text-left text-sm ${s.enabled ? 'font-medium' : 'text-gray-400 line-through'}`}
                    >
                      {s.title || SECTION_SCHEMA[s.type].label}
                    </button>
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30" aria-label="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30" aria-label="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSection(s.sectionId, { enabled: !s.enabled })}
                      className="rounded p-1 text-gray-600 hover:bg-gray-100"
                      aria-label={s.enabled ? 'Hide section' : 'Show section'}
                      title={s.enabled ? 'Visible. Click to hide' : 'Hidden. Click to show'}
                    >
                      {s.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button type="button" onClick={() => removeSection(s.sectionId)} className="rounded p-1 text-red-600 hover:bg-red-50" aria-label="Delete section">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
                {sections.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-gray-500">No sections. Add one below.</li>
                )}
              </ul>
              <div className="flex items-end gap-2 border-t border-gray-200 p-3">
                <SelectField className="flex-1" label="Add a section" value={addType} onChange={(e) => setAddType(e.target.value)}>
                  {SECTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {SECTION_SCHEMA[t].label}
                    </option>
                  ))}
                </SelectField>
                <Button type="button" variant="secondary" onClick={addSection}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selected ? (
              <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold">Edit: {SECTION_SCHEMA[selected.type].label}</h2>
                  {!selected.enabled && (
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Hidden</span>
                  )}
                </div>
                <SectionEditor
                  key={selected.sectionId}
                  section={selected}
                  onTitleChange={(v) => updateSection(selected.sectionId, { title: v })}
                  onContentChange={(key, v) => updateContent(selected.sectionId, key, v)}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
                Select a section on the left to edit it.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}