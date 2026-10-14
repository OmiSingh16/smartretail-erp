export function CategoriesListSkeleton() {
  return (
    <div className="clay rounded-2xl overflow-hidden">
      {/* header row */}
      <div className="border-b border-white/5 px-4 py-3 flex items-center gap-4">
        <div className="h-3 w-24 rounded bg-white/5 animate-pulse" />
        <div className="h-3 w-16 rounded bg-white/5 animate-pulse ml-auto" />
        <div className="h-3 w-16 rounded bg-white/5 animate-pulse" />
      </div>

      {/* 3 skeleton rows */}
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="border-b border-white/5 last:border-b-0 px-4 py-4 flex items-center gap-4"
        >
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 rounded bg-white/5 animate-pulse" />
            <div className="h-3 w-48 rounded bg-white/[0.03] animate-pulse" />
          </div>
          <div className="h-3 w-8 rounded bg-white/5 animate-pulse" />
          <div className="h-5 w-16 rounded-full bg-white/5 animate-pulse" />
          <div className="h-7 w-16 rounded bg-white/5 animate-pulse" />
        </div>
      ))}
    </div>
  );
}