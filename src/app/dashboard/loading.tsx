/**
 * Route-level loading state for every dashboard segment. Without one, navigating to a server-
 * rendered page left the previous screen frozen until its data resolved, with no feedback.
 */
export default function DashboardLoading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <div className="w-8 h-8 border-4 border-line border-t-emerald-600 rounded-full animate-spin" />
      <p className="text-sm text-muted font-medium">Loading…</p>
    </div>
  );
}
