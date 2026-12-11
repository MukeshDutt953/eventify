const colors = {
  draft: 'bg-gray-100 text-gray-700',
  published: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function StatusBadge({ status, registrationClosed }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
          colors[status] || colors.draft
        }`}
      >
        {status}
      </span>
      {registrationClosed && status === 'published' && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
          Registration closed
        </span>
      )}
    </span>
  );
}