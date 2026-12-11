const inputClass =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500';

function FieldRow({ field, value, error, onChange }) {
  const id = `f-${field.fieldId}`;
  const border = error ? 'border-red-400' : 'border-gray-300';
  let control;

  switch (field.type) {
    case 'textarea':
      control = (
        <textarea
          id={id}
          rows={3}
          value={value || ''}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} ${border}`}
        />
      );
      break;

    case 'dropdown':
      control = (
        <select
          id={id}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} ${border}`}
        >
          <option value="">Select...</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;

    case 'radio':
      control = (
        <div className="space-y-2">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm text-gray-800">
              <input
                type="radio"
                name={id}
                checked={value === o}
                onChange={() => onChange(o)}
                className="h-4 w-4"
              />
              {o}
            </label>
          ))}
        </div>
      );
      break;

    case 'checkbox': {
      const selected = Array.isArray(value) ? value : [];
      control = (
        <div className="space-y-2">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm text-gray-800">
              <input
                type="checkbox"
                checked={selected.includes(o)}
                onChange={() =>
                  onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o])
                }
                className="h-4 w-4 rounded"
              />
              {o}
            </label>
          ))}
        </div>
      );
      break;
    }

    default: {
      const typeMap = { email: 'email', phone: 'tel', number: 'number', date: 'date', text: 'text' };
      control = (
        <input
          id={id}
          type={typeMap[field.type] || 'text'}
          value={value || ''}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} ${border}`}
        />
      );
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {field.label}
        {field.required && <span className="text-red-500"> *</span>}
      </label>
      {control}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function DynamicForm({ fields, values, errors, onChange }) {
  return (
    <div className="space-y-4">
      {fields.map((f) => (
        <FieldRow
          key={f.fieldId}
          field={f}
          value={values[f.fieldId]}
          error={errors[f.fieldId]}
          onChange={(v) => onChange(f.fieldId, v)}
        />
      ))}
    </div>
  );
}