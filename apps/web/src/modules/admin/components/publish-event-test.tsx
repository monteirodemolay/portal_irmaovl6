'use client';
import { useActionState, useEffect, useMemo, useState } from 'react';
import { publishEventFromStepsAction } from '@/modules/agenda/actions/agenda-actions';
import { uploadPhotoFromBrowser } from '@/lib/media/upload-photo-from-browser';
const KEY = 'gestao-vl6-publicar-evento-passos';
const STEPS = ['Registrar', 'Fotos', 'Prévias', 'Publicar'] as const;
type Draft = {
  tipo: string;
  titulo: string;
  dataInicio: string;
  local: string;
  descricao: string;
  destaques: string;
  agenda: boolean;
  noticia: boolean;
  aviso: boolean;
  whatsapp: boolean;
  fotos: string[];
  capa: number;
  legendaCapa: string;
};
const empty: Draft = {
  tipo: 'sessao',
  titulo: '',
  dataInicio: '',
  local: 'Loja Maçônica Verdadeira Luz nº 06',
  descricao: '',
  destaques: '',
  agenda: true,
  noticia: true,
  aviso: true,
  whatsapp: true,
  fotos: [],
  capa: 0,
  legendaCapa: '',
};
const slugify = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
export function PublishEventTest({ canCreate }: { canCreate: boolean }) {
  const [draft, setDraft] = useState<Draft>(empty);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState<'portal' | 'site' | 'whatsapp'>('portal');
  const [saved, setSaved] = useState('');
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [state, action, pending] = useActionState(publishEventFromStepsAction, { error: null });
  useEffect(() => {
    try {
      const r = localStorage.getItem(KEY);
      if (r) setDraft({ ...empty, ...JSON.parse(r) });
    } catch {}
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(draft));
        setSaved('Rascunho salvo automaticamente neste aparelho, sem avisar ninguém.');
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [draft]);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const date = draft.dataInicio
    ? new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(new Date(draft.dataInicio))
    : 'Data a definir';
  const slug = slugify(draft.titulo) || 'noticia';
  const whats = useMemo(
    () =>
      `🔺 *${draft.titulo || 'Evento da Verdadeira Luz nº 06'}* 🔺\n🗓️ ${date}\n📍 ${draft.local}\n\n${draft.descricao || 'Em breve, mais informações.'}${draft.destaques ? `\n\n✨ ${draft.destaques}` : ''}\n\n📸 Confira no Portal do Irmão e no Site da Loja:\nhttps://www.vl6.com.br/noticias/${slug}\n\nTríplice e fraternal abraço.\n\n*A∴R∴B∴G∴B∴L∴S∴ Verdadeira Luz nº 6*\nGestão 2026/2027: Fortalecendo Laços, Construindo o Futuro`,
    [draft, date, slug],
  );
  const canContinue =
    step !== 0 ||
    (draft.titulo.trim().length >= 3 &&
      !!draft.dataInicio &&
      !!draft.local.trim() &&
      (!draft.noticia || draft.descricao.trim().length >= 10));
  async function handleFiles(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    setErrors([]);
    setUploading((n) => n + files.length);
    await Promise.all(
      files.map(async (file) => {
        try {
          const url = await uploadPhotoFromBrowser(file, {
            titulo: draft.titulo || 'Evento da Verdadeira Luz nº 06',
            data: draft.dataInicio.slice(0, 10),
            categoria: 'Notícias',
            blobPrefix: 'noticias',
          });
          setDraft((d) => ({ ...d, fotos: [...d.fotos, url] }));
        } catch (e) {
          setErrors((c) => [
            ...c,
            `${file.name}: ${e instanceof Error ? e.message : 'falha no envio'}`,
          ]);
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
  }
  if (!canCreate)
    return (
      <section className="border-border bg-surface rounded-3xl border p-6">
        <h2 className="font-display text-2xl font-semibold">Publicar de dentro do Evento</h2>
        <p className="text-muted mt-2 text-sm">
          Seu perfil não cria Evento. Nenhum acesso novo foi aberto.
        </p>
      </section>
    );
  const destinations = [
    {
      key: 'agenda' as const,
      label: 'Agenda e presença no Portal',
      text: 'O Evento entra na agenda dos Irmãos, com confirmação de presença.',
    },
    {
      key: 'noticia' as const,
      label: 'Notícia no Portal e no Site',
      text: 'O relato vira notícia interna e pública, categoria Notícias, autor Redação.',
    },
    {
      key: 'aviso' as const,
      label: 'Aviso aos Irmãos',
      text: 'Aviso curto de que a notícia foi publicada no Portal.',
    },
    {
      key: 'whatsapp' as const,
      label: 'Chamado de WhatsApp',
      text: 'Texto pronto para colar no grupo, gerado a partir deste Evento.',
    },
  ];
  const input = 'border-border mt-1 min-h-12 w-full min-w-0 rounded-xl border px-3';
  return (
    <section
      className="border-primary/15 bg-surface min-w-0 overflow-hidden rounded-3xl border shadow-sm"
      aria-labelledby="publicar-evento"
    >
      <div className="bg-primary p-6 text-white sm:p-8">
        <p className="text-accent text-xs font-semibold uppercase tracking-[0.22em]">
          Gestão VL6 · Publicar de dentro do Evento
        </p>
        <h2 id="publicar-evento" className="font-display mt-2 text-3xl font-semibold">
          Registrar uma vez, publicar de dentro do Evento
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-white/80">
          Do mesmo Evento saem a agenda, a notícia no Portal e no Site, o aviso aos Irmãos e o
          chamado de WhatsApp. Rascunho não avisa ninguém e nada publica sem a confirmação final.
        </p>
      </div>
      <form action={action} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 p-5 sm:p-8">
        {(
          [
            ['tipo', draft.tipo],
            ['titulo', draft.titulo],
            ['dataInicio', draft.dataInicio],
            ['local', draft.local],
            ['descricao', draft.descricao],
            ['destaques', draft.destaques],
            ['destinoAgenda', draft.agenda ? '1' : '0'],
            ['destinoNoticia', draft.noticia ? '1' : '0'],
            ['destinoAviso', draft.aviso ? '1' : '0'],
            ['fotoUrls', JSON.stringify(draft.fotos)],
            ['capaUrl', draft.fotos[draft.capa] ?? ''],
            ['legendaCapa', draft.legendaCapa],
          ] as const
        ).map(([n, v]) => (
          <input key={n} type="hidden" name={n} value={v} />
        ))}
        <ol className="grid min-w-0 grid-cols-4 gap-2" aria-label="Passos da publicação">
          {STEPS.map((label, i) => (
            <li key={label} className="min-w-0">
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                aria-current={step === i ? 'step' : undefined}
                className={`min-h-12 w-full min-w-0 rounded-xl px-2 text-xs font-bold sm:text-sm ${step === i ? 'bg-primary text-white' : i < step ? 'bg-accent/25 text-primary' : 'border-border border'}`}
              >
                {i + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
        {step === 0 && (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <h3 className="font-display text-2xl font-semibold">
              Passo 1 de 4 · Registrar o Evento
            </h3>
            <p className="text-muted text-sm">
              Os dados são escritos uma única vez. Agenda, notícia, aviso e chamado nascem deles.
            </p>
            <label className="block min-w-0 text-sm font-semibold">
              Tipo de Evento
              <select
                value={draft.tipo}
                onChange={(e) => set({ tipo: e.target.value })}
                className={input}
              >
                <option value="sessao">Sessão da Loja</option>
                <option value="evento">Evento</option>
                <option value="confraternizacao">Confraternização</option>
                <option value="curso">Curso</option>
                <option value="palestra">Palestra</option>
                <option value="aniversario">Aniversário</option>
              </select>
            </label>
            <label className="block min-w-0 text-sm font-semibold">
              Título
              <input
                required
                value={draft.titulo}
                onChange={(e) => set({ titulo: e.target.value })}
                placeholder="Ex.: Última sessão de 2026"
                className={input}
              />
            </label>
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <label className="block min-w-0 text-sm font-semibold">
                Data e hora
                <input
                  required
                  type="datetime-local"
                  value={draft.dataInicio}
                  onChange={(e) => set({ dataInicio: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block min-w-0 text-sm font-semibold">
                Local
                <input
                  required
                  value={draft.local}
                  onChange={(e) => set({ local: e.target.value })}
                  className={input}
                />
              </label>
            </div>
            <label className="block min-w-0 text-sm font-semibold">
              Relato do Evento
              <textarea
                rows={6}
                value={draft.descricao}
                onChange={(e) => set({ descricao: e.target.value })}
                placeholder="Conte como foi, com os fatos que a notícia e o chamado vão usar."
                className="border-border mt-1 w-full min-w-0 rounded-xl border px-3 py-3"
              />
            </label>
            <label className="block min-w-0 text-sm font-semibold">
              Destaques
              <input
                value={draft.destaques}
                onChange={(e) => set({ destaques: e.target.value })}
                placeholder="Ex.: Filiação, honrarias e prestações de contas"
                className={input}
              />
            </label>
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold">Destinos deste Evento</legend>
              <p className="text-muted mt-1 text-xs">
                Tudo fica vinculado ao mesmo Evento. Desligar um destino não apaga o registro.
              </p>
              <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
                {destinations.map((item) => (
                  <label
                    key={item.key}
                    className="border-border flex min-w-0 items-start gap-3 rounded-xl border p-4"
                  >
                    <input
                      type="checkbox"
                      checked={draft[item.key]}
                      onChange={(e) => set({ [item.key]: e.target.checked } as Partial<Draft>)}
                      className="mt-1 h-5 w-5 shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{item.label}</span>
                      <span className="text-muted block text-xs">{item.text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}
        {step === 1 && (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <h3 className="font-display text-2xl font-semibold">Passo 2 de 4 · Fotos do Evento</h3>
            <p className="text-muted text-sm">
              As fotos ficam guardadas no próprio Evento e acompanham a notícia no Portal e no Site.
              Toque em uma miniatura para torná-la a capa.
            </p>
            <label className="border-border flex min-h-14 cursor-pointer items-center justify-center rounded-xl border border-dashed px-4 text-center text-sm font-bold">
              {uploading
                ? `Enviando ${uploading} foto(s)…`
                : '+ Enviar fotos do celular ou do computador'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="sr-only"
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            {errors.map((e) => (
              <p key={e} className="text-sm text-red-700" role="alert">
                {e}
              </p>
            ))}
            {draft.fotos.length > 0 && (
              <div className="grid min-w-0 grid-cols-3 gap-2 sm:grid-cols-4">
                {draft.fotos.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => set({ capa: i })}
                    className={`relative min-w-0 overflow-hidden rounded-xl ${draft.capa === i ? 'ring-accent ring-4' : ''}`}
                    aria-label={`Usar foto ${i + 1} como capa`}
                  >
                    <img src={url} alt="" className="aspect-square w-full object-cover" />
                    {draft.capa === i && (
                      <span className="bg-accent text-primary-dark absolute left-2 top-2 rounded-full px-2 py-1 text-[10px] font-black">
                        CAPA
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
            <label className="block min-w-0 text-sm font-semibold">
              Legenda da capa
              <input
                value={draft.legendaCapa}
                onChange={(e) => set({ legendaCapa: e.target.value })}
                placeholder="Ex.: Templo da Verdadeira Luz nº 06, em Rio Verde (GO)."
                className={input}
              />
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <h3 className="font-display text-2xl font-semibold">
              Passo 3 de 4 · Prévias antes de publicar
            </h3>
            <p className="text-muted text-sm">
              Confira como o Evento aparece para o Irmão no Portal, para o público no Site e no
              chamado de WhatsApp. Nada foi publicado ainda.
            </p>
            <div className="flex min-w-0 flex-wrap gap-2">
              {(['portal', 'site', 'whatsapp'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPreview(k)}
                  className={`min-h-11 rounded-full px-4 text-sm font-bold capitalize ${preview === k ? 'bg-primary text-white' : 'border-border border'}`}
                >
                  {k === 'whatsapp' ? 'WhatsApp' : k}
                </button>
              ))}
            </div>
            {preview === 'whatsapp' ? (
              <pre className="border-border min-w-0 whitespace-pre-wrap break-words rounded-2xl border bg-[#f7f4ec] p-5 font-sans text-sm leading-relaxed">
                {whats}
              </pre>
            ) : (
              <article className="border-border min-w-0 overflow-hidden rounded-2xl border bg-[#f7f4ec]">
                {draft.fotos[draft.capa] && (
                  <img
                    src={draft.fotos[draft.capa]}
                    alt={draft.legendaCapa}
                    className="aspect-[16/9] w-full object-cover"
                  />
                )}
                <div className="min-w-0 p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#9a7424]">
                    {preview === 'portal'
                      ? 'Portal do Irmão · Notícias'
                      : 'Site público · Notícias'}
                  </p>
                  <h4 className="font-display mt-2 break-words text-3xl">
                    {draft.titulo || 'Título do Evento'}
                  </h4>
                  {draft.destaques && <p className="mt-2 font-semibold">{draft.destaques}</p>}
                  <p className="text-muted mt-2 text-sm">
                    {date} · {draft.local}
                  </p>
                  <p className="mt-4 whitespace-pre-wrap leading-relaxed">
                    {draft.descricao || 'Relato do Evento.'}
                  </p>
                  <p className="text-muted mt-4 text-sm">Redação · Vinculado ao Evento</p>
                </div>
              </article>
            )}
          </div>
        )}
        {step === 3 && (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <h3 className="font-display text-2xl font-semibold">Passo 4 de 4 · Publicar</h3>
            <p className="text-muted text-sm">
              Confira os destinos. A publicação só acontece depois da confirmação final, e o Evento
              continua editável na Administração.
            </p>
            <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
              {destinations
                .filter((i) => draft[i.key])
                .map((i) => (
                  <li key={i.key} className="border-border min-w-0 rounded-xl border p-4 text-sm">
                    <strong>✓ {i.label}</strong>
                    <span className="text-muted block">{i.text}</span>
                  </li>
                ))}
            </ul>
            {draft.whatsapp && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(whats);
                  setCopied(true);
                }}
                className="border-border min-h-12 rounded-xl border px-4 font-bold"
              >
                {copied ? 'Chamado copiado' : 'Copiar chamado de WhatsApp'}
              </button>
            )}
          </div>
        )}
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
        <div className="flex min-w-0 flex-wrap gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="border-border min-h-12 rounded-xl border px-4 font-semibold"
            >
              Voltar
            </button>
          )}
          <button
            type="submit"
            name="intent"
            value="rascunho"
            disabled={pending || uploading > 0}
            className="border-border min-h-12 rounded-xl border px-4 font-bold disabled:opacity-60"
          >
            {pending ? 'Salvando…' : 'Salvar rascunho'}
          </button>
          {step < 3 ? (
            <button
              type="button"
              disabled={!canContinue || uploading > 0}
              onClick={() => setStep(step + 1)}
              className="bg-accent text-primary-dark min-h-12 rounded-xl px-5 font-bold disabled:opacity-50"
            >
              {step === 0
                ? 'Continuar para as fotos'
                : step === 1
                  ? 'Ver as prévias'
                  : 'Ir para publicar'}
            </button>
          ) : (
            <button
              type="button"
              disabled={pending || uploading > 0}
              onClick={() => setConfirming(true)}
              className="bg-accent text-primary-dark min-h-12 rounded-xl px-5 font-bold disabled:opacity-60"
            >
              Publicar tudo
            </button>
          )}
        </div>
        {confirming && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-publicacao"
          >
            <div className="bg-surface w-full min-w-0 max-w-lg rounded-3xl p-6 shadow-xl">
              <h3 id="confirmar-publicacao" className="font-display text-2xl font-semibold">
                Publicar {draft.titulo || 'este Evento'}?
              </h3>
              <p className="text-muted mt-2 text-sm">
                Este é o toque que publica. Antes dele, nada sai do rascunho.
              </p>
              <ul className="mt-4 grid gap-2 text-sm">
                {destinations
                  .filter((i) => draft[i.key])
                  .map((i) => (
                    <li key={i.key}>✓ {i.label}</li>
                  ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="border-border min-h-12 rounded-xl border px-4 font-semibold"
                >
                  Voltar e conferir
                </button>
                <button
                  type="submit"
                  name="intent"
                  value="publicar"
                  disabled={pending}
                  className="bg-accent text-primary-dark min-h-12 rounded-xl px-5 font-bold disabled:opacity-60"
                >
                  {pending ? 'Publicando…' : 'Confirmar e publicar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
