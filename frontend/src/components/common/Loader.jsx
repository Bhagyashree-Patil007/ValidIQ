import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 text-text-muted"
    >
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        {content}
      </div>
    );
  }

  return <div className="flex items-center justify-center p-6">{content}</div>;
}
