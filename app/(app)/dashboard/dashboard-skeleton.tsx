export function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      {/* KPI grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="clay rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded bg-white/5 animate-pulse" />
              <div className="h-8 w-8 rounded-lg bg-white/5 animate-pulse" />
            </div>
            <div className="h-7 w-32 rounded bg-white/5 animate-pulse" />
            <div className="h-3 w-40 rounded bg-white/[0.03] animate-pulse" />
          </div>
        ))}
      </div>

      {/* Chart placeholder skeleton */}
      <div className="clay rounded-2xl h-80 animate-pulse" />

      {/* Low stock skeleton */}
      <div className="clay rounded-2xl p-6 space-y-4">
        <div className="h-4 w-40 rounded bg-white/5 animate-pulse" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-4 w-48 rounded bg-white/5 animate-pulse" />
            <div className="h-4 w-20 rounded bg-white/5 animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}