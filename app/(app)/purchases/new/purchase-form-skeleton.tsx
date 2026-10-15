export function PurchaseFormSkeleton() {
  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="clay rounded-2xl p-6 space-y-4">
        <div className="h-4 w-32 rounded bg-white/5 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-10 rounded-lg bg-white/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 animate-pulse" />
          <div className="h-10 rounded-lg bg-white/5 animate-pulse" />
        </div>
      </div>

      {/* Items card */}
      <div className="clay rounded-2xl p-6 space-y-4">
        <div className="h-4 w-24 rounded bg-white/5 animate-pulse" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 rounded-lg bg-white/5 animate-pulse" />
        ))}
      </div>

      {/* Totals card */}
      <div className="clay rounded-2xl p-6 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-4 w-full rounded bg-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  );
}