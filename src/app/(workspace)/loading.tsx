export default function WorkspaceLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading workspace">
      <div className="border-b border-border-subtle pb-5">
        <div className="h-3 w-40 rounded bg-surface-elevated" />
        <div className="mt-2.5 h-8 w-64 rounded-lg bg-surface-elevated" />
        <div className="mt-2 h-4 w-96 max-w-full rounded bg-surface-elevated/70" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((key) => (
          <div key={key} className="panel h-28 bg-surface/80" />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="panel h-64 bg-surface/80 lg:col-span-6" />
        <div className="panel h-64 bg-surface/80 lg:col-span-6" />
      </div>
    </div>
  );
}
