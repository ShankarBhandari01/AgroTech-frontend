export function StatCard({ stat }: any) {
  return (
    <div className="rounded-2xl p-5 bg-surface border border-line hover:shadow-md transition">
      <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
      <div className="text-sm text-muted">{stat.label}</div>
    </div>
  );
}