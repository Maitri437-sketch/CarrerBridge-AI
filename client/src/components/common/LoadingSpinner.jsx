import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, label = 'Loading...' }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        {content}
      </div>
    );
  }

  return content;
}
