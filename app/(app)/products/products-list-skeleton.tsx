export function ProductsListSkeleton() {
  return (
    <div className="space-y-4">
      {/* Toolbar skeleton */}
      <div className="clay rounded-2xl p-4 flex items-center gap-3 flex-wrap">
        <div className="h-9 w-64 rounded-lg bg-white/5 animate-pulse" />
        <div className="h-9 w-32 rounded-lg bg-white/5 animate-pulse" />
        <div className="h-9 w-32 rounded-lg bg-white/5 animate-pulse" />
        <div className="h-9 w-32 rounded-lg bg-white/5 animate-pulse ml-auto" />
      </div>

      {/* Table skeleton */}
      <div className="clay rounded-2xl overflow-hidden">
        <div className="border-b border-white/5 px-4 py-3 flex items-center gap-4">
          <div className="h-3 w-32 rounded bg-white/5 animate-pulse" />
          <div className="h-3 w-20 rounded bg-white/5 animate-pulse ml-auto" />
          <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
          <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="border-b border-white/5 last:border-b-0 px-4 py-3 flex items-center gap-4"
          >
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 rounded bg-white/5 animate-pulse" />
              <div className="h-3 w-24 rounded bg-white/[0.03] animate-pulse" />
            </div>
            <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
            <div className="h-3 w-16 rounded bg-white/5 animate-pulse" />
            <div className="h-5 w-16 rounded-full bg-white/5 animate-pulse" />
            <div className="h-7 w-20 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}