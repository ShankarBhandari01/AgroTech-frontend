export function ShimmerCard() {
  return (
    <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-line shadow-sm animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-line rounded-lg"></div>
        <div className="w-24 h-4 bg-line rounded"></div>
      </div>
      <div className="w-32 h-8 bg-line rounded mb-2"></div>
      <div className="w-48 h-3 bg-subtle rounded"></div>
    </div>
  );
}

export function ShimmerTable() {
  return (
    <div className="bg-surface rounded-xl border border-line shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
        <div className="w-48 h-6 bg-line rounded animate-pulse"></div>
        <div className="w-24 h-6 bg-line rounded animate-pulse"></div>
      </div>
      <div className="p-4 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex gap-4 animate-pulse">
            <div className="w-1/4 h-4 bg-line rounded"></div>
            <div className="w-1/4 h-4 bg-line rounded"></div>
            <div className="w-1/4 h-4 bg-line rounded"></div>
            <div className="w-1/4 h-4 bg-line rounded"></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShimmerChart() {
  return (
    <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-line shadow-sm animate-pulse h-[300px] flex flex-col">
      <div className="w-48 h-6 bg-line rounded mb-6"></div>
      <div className="flex-1 w-full bg-subtle rounded-lg"></div>
    </div>
  );
}
