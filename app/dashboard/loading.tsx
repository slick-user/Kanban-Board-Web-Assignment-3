export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="h-4 w-32 animate-pulse rounded bg-line" />
        <div className="h-8 w-72 max-w-full animate-pulse rounded bg-line" />
        <div className="h-4 w-64 max-w-full animate-pulse rounded bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-line bg-white" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl border border-line bg-white" />
    </div>
  );
}
