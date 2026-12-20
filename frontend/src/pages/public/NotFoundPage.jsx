import { ArrowLeft, Compass } from 'lucide-react';
import Button from '../../components/common/Button.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Compass className="h-7 w-7" />
      </div>
      <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        The page you are looking for doesn&apos;t exist or may be added in an upcoming
        phase.
      </p>
      <div className="mt-6">
        <Button to="/" variant="secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Button>
      </div>
    </div>
  );
}
