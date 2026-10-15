export function InvoiceSkeleton() {
  return (
    <div className="space-y-4">
      <div className="clay rounded-2xl p-6 space-y-4">
        <div className="h-6 w-48 rounded bg-white/5 animate-pulse" />
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-white/5 animate-pulse" />
            <div className="h-3 w-40 rounded bg-white/5 animate-pulse" />
            <div className="h-3 w-36 rounded bg-white/5 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-white/5 animate-pulse ml-auto" />
            <div className="h-3 w-40 rounded bg-white/5 animate-pulse ml-auto" />
          </div>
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