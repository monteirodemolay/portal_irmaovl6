export default function MemberLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-5">
      <span className="sr-only">Carregando conteúdo…</span>
      <div aria-hidden="true" className="bg-surface ring-accent/20 h-40 rounded-2xl ring-1 motion-safe:animate-pulse" />
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="bg-surface h-48 rounded-2xl motion-safe:animate-pulse" />
        ))}
      </div>
      <div aria-hidden="true" className="bg-surface h-64 rounded-2xl motion-safe:animate-pulse" />
    </div>
  );
}
