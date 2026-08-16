import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-app px-6 text-center">
      <p className="text-sm font-mono text-muted">404</p>
      <h1 className="mt-2 text-2xl font-bold text-content">Page not found</h1>
      <p className="mt-2 text-sm text-muted max-w-md">
        The page you were looking for doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
