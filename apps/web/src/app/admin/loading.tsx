export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-5">
      <span className="sr-only">Carregando a área administrativa…</span>
      <div aria-hidden="true" className="bg-surface ring-accent/20 h-36 rounded-2xl ring-1 motion-safe:animate-pulse" />
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="bg-surface h-32 rounded-2xl motion-safe:animate-pulse" />
        ))}
      </div>
      <div aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        <div className="bg-surface h-72 rounded-2xl motion-safe:animate-pulse" />
        <div className="bg-surface h-72 rounded-2xl motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
