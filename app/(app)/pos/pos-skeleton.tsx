export function PosSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4">
      {/* Left — product panel */}
      <div className="space-y-4">
        <div className="clay rounded-2xl p-3">
          <div className="h-10 w-full rounded-lg bg-white/5 animate-pulse" />
          <div className="flex gap-2 mt-3 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-8 w-24 rounded-lg bg-white/5 animate-pulse shrink-0"
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="clay rounded-xl p-3 h-32 animate-pulse" />
          ))}
        </div>
      </div>

      {/* Right — cart */}
      <div className="clay rounded-2xl p-4 h-[600px] animate-pulse" />
    </div>
  );
}