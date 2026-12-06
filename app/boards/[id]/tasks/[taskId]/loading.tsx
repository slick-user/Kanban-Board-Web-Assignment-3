export default function Loading() {
  return (
    <div className="animate-pulse space-y-8" aria-busy="true" aria-label="Loading task">
      <div className="h-4 w-72 rounded bg-ink/10" />
      <div className="h-56 max-w-2xl rounded-xl bg-ink/10" />
      <div className="h-40 max-w-2xl rounded-xl bg-ink/10" />
    </div>
  );
}
