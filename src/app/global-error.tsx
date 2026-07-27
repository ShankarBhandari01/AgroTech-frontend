'use client';

import { useEffect } from 'react';

/**
 * Catches errors thrown in the root layout itself (the one place a segment-level error.tsx
 * can't reach). Without this, a crash anywhere above the route tree replaced the entire page
 * with Next.js's bare default fallback — reported as the whole app going black.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[app] root layout crashed:', error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex items-center justify-center min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
        <div className="max-w-md w-full text-center space-y-4 p-6">
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="text-sm text-slate-500">
            The application hit an unexpected error. Please try reloading the page.
          </p>
          <button
            onClick={reset}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-all"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
