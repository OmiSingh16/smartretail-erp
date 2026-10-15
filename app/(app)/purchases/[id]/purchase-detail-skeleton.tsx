export function PurchaseDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="clay rounded-2xl p-6 space-y-4">
        <div className="h-6 w-40 rounded bg-white/5 animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-4 w-full rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-full rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-full rounded bg-white/5 animate-pulse" />
        </div>
      </div>
      <div className="clay rounded-2xl p-6 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-10 w-full rounded bg-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  );
}