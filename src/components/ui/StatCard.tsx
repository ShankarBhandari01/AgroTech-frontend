export function StatCard({ stat }: any) {
  return (
    <div className="rounded-2xl p-5 bg-white border hover:shadow-md transition">
      <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
      <div className="text-sm text-stone-600">{stat.label}</div>
    </div>
  );
}