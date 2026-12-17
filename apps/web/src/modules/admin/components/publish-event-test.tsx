'use client';
import { useActionState, useEffect, useMemo, useState } from 'react';
import { createWorkspaceEventAction } from '@/modules/agenda/actions/agenda-actions';
const KEY = 'gestao-vl6-publicar-evento';
type Draft = {
  tipo: string;
  titulo: string;
  dataInicio: string;
  local: string;
  descricao: string;
  site: boolean;
  portal: boolean;
  whatsapp: boolean;
  rascunho: boolean;
};
const empty: Draft = {
  tipo: 'sessao',
  titulo: '',
  dataInicio: '',
  local: 'Loja Maçônica Verdadeira Luz nº 06',
  descricao: '',
  site: true,
  portal: true,
  whatsapp: false,
  rascunho: true,
};
export function PublishEventTest({ canCreate }: { canCreate: boolean }) {
  const [draft, setDraft] = useState<Draft>(empty);
  const [previous, setPrevious] = useState<Draft | null>(null);
  const [preview, setPreview] = useState<'site' | 'portal' | 'whatsapp'>('site');
  const [saved, setSaved] = useState('');
  const [state, action, pending] = useActionState(createWorkspaceEventAction, { error: null });
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setDraft({ ...empty, ...JSON.parse(raw) });
    } catch {}
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(draft));
        setSaved('Rascunho salvo automaticamente neste aparelho.');
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [draft]);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const date = draft.dataInicio
    ? new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(new Date(draft.dataInicio))
    : 'Data a definir';
  const whats = useMemo(
    () =>
      `🔺 *${draft.titulo || 'Evento da Verdadeira Luz nº 06'}* 🔺\n🗓️ ${date}\n📍 ${draft.local}\n\n${draft.descricao || 'Em breve, mais informações.'}\n\n👉 https://www.vl6.com.br/\n\n*A∴R∴B∴G∴B∴L∴S∴ Verdadeira Luz nº 6*`,
    [draft, date],
  );
  if (!canCreate)
    return (
      <section className="border-border bg-surface rounded-3xl border p-6">
        <h2 className="font-display text-2xl font-semibold">Publicar Evento</h2>
        <p className="text-muted mt-2 text-sm">
          Seu perfil não cria Evento. Nenhum acesso novo foi aberto.
        </p>
      </section>
    );
  return (
    <section
      className="border-primary/15 bg-surface overflow-hidden rounded-3xl border shadow-sm"
      aria-labelledby="publicar-evento"
    >
      <div className="bg-primary p-6 text-white sm:p-8">
        <p className="text-accent text-xs font-semibold uppercase tracking-[0.22em]">
          Gestão VL6 · primeiro teste
        </p>
        <h2 id="publicar-evento" className="font-display mt-2 text-3xl font-semibold">
          Publicar começa pelo Evento
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-white/80">
          Registre agora, complemente depois. Ao salvar, abre a ficha existente para fotos, notícia,
          aviso e publicação quando ocorrer.
        </p>
      </div>
      <form action={action} className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.1fr_.9fr]">
        <input type="hidden" name="sessionType" value="ordinaria" />
        {draft.rascunho && <input type="hidden" name="rascunho" value="1" />}
        <input type="hidden" name="sessionNature" value="regular" />
        <div className="space-y-4">
          <label className="block text-sm font-semibold">
            Tipo de Evento
            <select
              name="tipo"
              value={draft.tipo}
              onChange={(e) => set({ tipo: e.target.value })}
              className="border-border mt-1 min-h-12 w-full rounded-xl border px-3"
            >
              <option value="sessao">Sessão</option>
              <option value="evento">Evento</option>
              <option value="confraternizacao">Confraternização</option>
              <option value="curso">Curso</option>
              <option value="palestra">Palestra</option>
              <option value="aniversario">Aniversário</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Título
            <input
              required
              name="titulo"
              value={draft.titulo}
              onChange={(e) => set({ titulo: e.target.value })}
              placeholder="Ex.: Sessão Ordinária"
              className="border-border mt-1 min-h-12 w-full rounded-xl border px-3"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Data e hora
              <input
                required
                type="datetime-local"
                name="dataInicio"
                value={draft.dataInicio}
                onChange={(e) => set({ dataInicio: e.target.value })}
                className="border-border mt-1 min-h-12 w-full rounded-xl border px-3"
              />
            </label>
            <label className="block text-sm font-semibold">
              Local
              <input
                required
                name="local"
                value={draft.local}
                onChange={(e) => set({ local: e.target.value })}
                className="border-border mt-1 min-h-12 w-full rounded-xl border px-3"
              />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Descrição inicial
            <textarea
              name="descricao"
              rows={4}
              value={draft.descricao}
              onChange={(e) => set({ descricao: e.target.value })}
              className="border-border mt-1 w-full rounded-xl border px-3 py-3"
            />
          </label>
          <fieldset>
            <legend className="text-sm font-semibold">Destino escolhido</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['site', 'portal', 'whatsapp'] as const).map((k) => (
                <label
                  key={k}
                  className="border-border flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold capitalize"
                >
                  <input
                    type="checkbox"
                    checked={draft[k]}
                    onChange={(e) => set({ [k]: e.target.checked } as Partial<Draft>)}
                  />
                  {k === 'site' ? 'Site VL6' : k === 'portal' ? 'Portal do Irmão' : 'WhatsApp'}
                </label>
              ))}
            </div>
            <p className="text-muted mt-2 text-xs">
              Destino fica no rascunho e orienta a complementação. Publicação final continua na
              ficha existente, sem publicar por acidente.
            </p>
          </fieldset>
          <label className="border-border flex min-h-12 items-center gap-3 rounded-xl border px-4 text-sm font-semibold">
            <input
              type="checkbox"
              checked={draft.rascunho}
              onChange={(e) => set({ rascunho: e.target.checked })}
              className="h-5 w-5"
            />
            Salvar como rascunho, sem avisar ninguém. Complemento fotos e notícia depois, na
            ficha do Evento.
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={pending}
              onClick={(e) => {
                if (
                  !draft.rascunho &&
                  !window.confirm(
                    'Registrar e avisar os Irmãos agora? Para complementar antes, marque rascunho.',
                  )
                )
                  e.preventDefault();
              }}
              className="bg-accent text-primary-dark min-h-12 rounded-xl px-5 font-bold disabled:opacity-60"
            >
              {pending
                ? 'Salvando…'
                : draft.rascunho
                  ? 'Salvar rascunho e complementar'
                  : 'Registrar Evento e avisar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPrevious(draft);
                setDraft(empty);
              }}
              className="border-border min-h-12 rounded-xl border px-4 font-semibold"
            >
              Limpar
            </button>
            {previous && (
              <button
                type="button"
                onClick={() => {
                  setDraft(previous);
                  setPrevious(null);
                }}
                className="border-border min-h-12 rounded-xl border px-4 font-semibold"
              >
                Desfazer
              </button>
            )}
          </div>
          {saved && (
            <p className="text-muted text-xs" role="status">
              {saved}
            </p>
          )}
          {state.error && (
            <p className="text-sm text-red-700" role="alert">
              {state.error}
            </p>
          )}
        </div>
        <div className="bg-primary rounded-3xl p-5 text-white">
          <div className="flex gap-2">
            {(['site', 'portal', 'whatsapp'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPreview(k)}
                className={`min-h-11 rounded-full px-4 text-sm font-bold capitalize ${preview === k ? 'bg-accent text-primary-dark' : 'bg-white/10'}`}
              >
                {k}
              </button>
            ))}
          </div>
          {preview === 'whatsapp' ? (
            <>
              <pre className="mt-5 whitespace-pre-wrap rounded-2xl bg-white p-4 font-sans text-sm leading-relaxed text-slate-900">
                {whats}
              </pre>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(whats)}
                  className="bg-accent text-primary-dark min-h-11 rounded-xl px-4 font-bold"
                >
                  Copiar chamado
                </button>
                <a
                  className="min-h-11 rounded-xl bg-white/10 px-4 py-2.5 font-bold"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(whats)}`}
                >
                  Abrir WhatsApp
                </a>
              </div>
            </>
          ) : (
            <div className="mt-5 rounded-2xl bg-[#f7f4ec] p-5 text-slate-900">
              <p className="text-xs font-bold uppercase tracking-widest text-[#9a7424]">
                {preview === 'site' ? 'Site VL6' : 'Portal do Irmão'}
              </p>
              <h3 className="font-display mt-2 text-3xl">{draft.titulo || 'Título do Evento'}</h3>
              <p className="mt-2 text-sm">
                {date} · {draft.local}
              </p>
              <p className="mt-4 leading-relaxed">
                {draft.descricao || 'Descrição inicial do Evento.'}
              </p>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
