export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading boards">
      <div className="h-9 w-48 rounded bg-ink/10" />
      <div className="h-11 rounded-lg bg-ink/10" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-64 rounded-xl bg-ink/10" />
        ))}
      </div>
    </div>
  );
}
