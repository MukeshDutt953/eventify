import { Loader2 } from 'lucide-react';

export default function Spinner({ className = 'h-6 w-6' }) {
  return <Loader2 className={`animate-spin text-indigo-600 ${className}`} />;
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}