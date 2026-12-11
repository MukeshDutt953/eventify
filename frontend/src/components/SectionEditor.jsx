import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import Field from './ui/Field';
import Button from './ui/Button';
import { TextAreaField } from './ui/Controls';
import ImageUpload from './ImageUpload';
import { SECTION_SCHEMA } from '../utils/sectionSchema';

const swap = (list, i, j) => {
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
};

function FieldInput({ def, value, onChange }) {
  if (def.type === 'image') {
    return <ImageUpload label={def.label} value={value || ''} onChange={onChange} />;
  }
  if (def.type === 'textarea') {
    return (
      <TextAreaField
        label={def.label}
        rows={3}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <Field
      label={def.label}
      hint={def.hint}
      placeholder={def.placeholder}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function StringList({ def, items, onChange }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-gray-700">{def.label}</p>
      <div className="space-y-2">
        {items.map((val, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={val}
              placeholder={def.placeholder}
              onChange={(e) => onChange(items.map((x, idx) => (idx === i ? e.target.value : x)))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              aria-label="Remove"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="secondary" className="mt-2" onClick={() => onChange([...items, ''])}>
        <Plus className="h-4 w-4" />
        Add highlight
      </Button>
    </div>
  );
}

function ObjectList({ def, items, onChange }) {
  const setItem = (i, key, value) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, [key]: value } : it)));

  const addItem = () => {
    const blank = {};
    def.fields.forEach((f) => {
      blank[f.key] = '';
    });
    onChange([...items, blank]);
  };

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-gray-300 p-4 text-center text-sm text-gray-500">
          No {def.itemName}s yet. Click the button below to add one.
        </p>
      )}
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-gray-200 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold capitalize">
              {def.itemName} {i + 1}
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => onChange(swap(items, i, i - 1))}
                className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                aria-label="Move up"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={i === items.length - 1}
                onClick={() => onChange(swap(items, i, i + 1))}
                className="rounded p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                aria-label="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                className="rounded p-1 text-red-600 hover:bg-red-50"
                aria-label="Remove"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          {def.fields.map((f) => (
            <FieldInput
              key={f.key}
              def={f}
              value={item[f.key]}
              onChange={(v) => setItem(i, f.key, v)}
            />
          ))}
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={addItem}>
        <Plus className="h-4 w-4" />
        Add {def.itemName}
      </Button>
    </div>
  );
}

export default function SectionEditor({ section, onTitleChange, onContentChange }) {
  const schema = SECTION_SCHEMA[section.type];
  const content = section.content || {};

  return (
    <div className="space-y-5">
      {section.type !== 'hero' && (
        <Field
          label="Section heading"
          value={section.title || ''}
          onChange={(e) => onTitleChange(e.target.value)}
        />
      )}

      {schema.fields?.map((def) => (
        <FieldInput
          key={def.key}
          def={def}
          value={content[def.key]}
          onChange={(v) => onContentChange(def.key, v)}
        />
      ))}

      {schema.strings && (
        <StringList
          def={schema.strings}
          items={Array.isArray(content[schema.strings.key]) ? content[schema.strings.key] : []}
          onChange={(v) => onContentChange(schema.strings.key, v)}
        />
      )}

      {schema.list && (
        <ObjectList
          def={schema.list}
          items={Array.isArray(content[schema.list.key]) ? content[schema.list.key] : []}
          onChange={(v) => onContentChange(schema.list.key, v)}
        />
      )}
    </div>
  );
}