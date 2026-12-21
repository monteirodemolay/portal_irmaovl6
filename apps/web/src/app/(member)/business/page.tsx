import Link from '@/components/link';
import {
  AVAILABILITY_LABELS,
  BUSINESS_PAGE_KINDS,
  BUSINESS_PAGE_KIND_LABELS,
  JOB_MODE_LABELS,
  JOB_TYPE_LABELS,
  canSeeAvailability,
  hasPermission,
  isActiveActivity,
  isJobOpen,
  isResumeActive,
  mergeCategories,
  newestPages,
  pickRandomPage,
  searchPages,
  type BusinessPageKind,
} from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot, getIrmaosResumo } from '@/lib/business/snapshot';
import { CartaoPagina, Iniciais, LogoPagina } from '@/modules/business/components/pieces';
import {
  abaAcao,
  abaAtiva,
  campo,
  card,
  etiqueta,
  faixaAbas,
  linkAcao,
  linkPrimario,
  selo,
  subtitulo,
  texto,
  vazio,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'VL6 Business · Portal do Irmão' };

type Busca = {
  aba?: string;
  q?: string;
  tipo?: string;
  categoria?: string;
  cidade?: string;
  beneficio?: string;
  sus?: string;
};

/**
 * VL6 Business, tela de busca (tela 1 da especificação v3): abas Negócios,
 * Vagas e Currículos. Empresa em destaque sempre sorteada a cada abertura.
 */
export default async function BusinessInicioPage({
  searchParams,
}: {
  searchParams: Promise<Busca>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  if (!hasPermission(ctx, 'memberDirectory:read')) {
    return <p className={vazio}>Sua função não tem acesso ao VL6 Business.</p>;
  }
  const [snap, irmaos, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    getIrmaosResumo(ctx.tenantId),
    resolverActor(session),
  ]);
  const aba = params.aba === 'vagas' || params.aba === 'curriculos' ? params.aba : 'negocios';
  const now = new Date();
  const irmaosPorPagina = new Map<string, Set<string>>();
  for (const a of snap.activities.filter(isActiveActivity)) {
    for (const id of [a.pageId, ...a.locais.map((l) => l.pageId)]) {
      if (!id) continue;
      const s = irmaosPorPagina.get(id) ?? new Set<string>();
      s.add(a.memberId);
      irmaosPorPagina.set(id, s);
    }
  }
  const categorias = mergeCategories(
    snap.categories.filter((c) => c.deletedAt === null).map((c) => c.nome),
  );
  const cidadesComPagina = [
    ...new Set(
      snap.pages
        .filter((p) => p.deletedAt === null && p.cidade)
        .map((p) => (p.cidade ?? '').trim()),
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const tipo = (BUSINESS_PAGE_KINDS as readonly string[]).includes(params.tipo ?? '')
    ? (params.tipo as BusinessPageKind)
    : 'todos';
  const filtrando = Boolean(
    params.q ||
    params.categoria ||
    params.cidade ||
    params.beneficio ||
    params.sus ||
    tipo !== 'todos',
  );
  const resultados = searchPages(snap.pages, snap.activities, {
    termo: params.q,
    tipo,
    categoria: params.categoria,
    cidade: params.cidade,
    somenteBeneficio: params.beneficio === '1',
    somenteSus: params.sus === '1',
  });
  const sorteada = pickRandomPage(
    snap.pages.filter((p) => irmaosPorPagina.has(p.id) || p.criadaPorMemberId),
  );
  const novos = newestPages(snap.pages, now, 30, 6);
  const vagas = snap.jobs
    .filter((j) => isJobOpen(j, now))
    .sort((a, b) => a.prazo.getTime() - b.prazo.getTime());
  const publicaVagas = actor
    ? snap.jobs.some((j) => j.publicadaPorMemberId === actor.memberId)
    : false;
  const nomeIrmao = new Map(irmaos.map((i) => [i.id, i]));
  const curriculos = snap.resumes
    .filter((r) => isResumeActive(r, now))
    .filter((r) => r.tipo === 'irmao' || r.disponibilidade !== 'nao')
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  const abaLink = (valor: string, rotulo: string) => (
    <Link
      href={`/business?aba=${valor}`}
      className={aba === valor ? abaAtiva : abaAcao}
      aria-current={aba === valor ? 'page' : undefined}
    >
      {rotulo}
    </Link>
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className="min-w-0 rounded-3xl bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)] sm:p-7">
        <span className="inline-flex rounded-full bg-[#f3d98b] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0b1f3a]">
          Entre Irmãos
        </span>
        <h1 className="font-display mt-3 text-3xl font-bold leading-tight sm:text-4xl">
          VL6 Business
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#d9e0ec]">
          Onde os Irmãos trabalham, o que oferecem, vagas e currículos. Compre de um Irmão e mostre
          o benefício pelo Portal.
        </p>
        <form action="/business" className="mt-4 flex min-w-0 gap-2">
          <input type="hidden" name="aba" value="negocios" />
          <input
            name="q"
            defaultValue={params.q ?? ''}
            placeholder="O que você procura? Ex.: cimento, advogado, dentista"
            className={`${campo} flex-1`}
            aria-label="Buscar no VL6 Business"
          />
          <button className="inline-flex min-h-11 items-center rounded-full bg-[#c9a44c] px-5 text-sm font-extrabold text-[#0b1f3a]">
            Buscar
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/business/meu-espaco"
            className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#f3d98b]"
          >
            Meu espaço no Business
          </Link>
        </div>
      </section>

      <nav aria-label="Seções do VL6 Business" className={faixaAbas}>
        {abaLink('negocios', 'Negócios')}
        {abaLink('vagas', `Vagas${vagas.length ? ` (${vagas.length})` : ''}`)}
        {abaLink('curriculos', 'Currículos')}
      </nav>

      {aba === 'negocios' && (
        <>
          <section className={card}>
            <form
              action="/business"
              className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-4"
            >
              <input type="hidden" name="aba" value="negocios" />
              {params.q && <input type="hidden" name="q" value={params.q} />}
              <label className="grid min-w-0 gap-1 text-xs font-bold text-[#43536b]">
                Tipo
                <select name="tipo" defaultValue={tipo} className={campo}>
                  <option value="todos">Todos</option>
                  {BUSINESS_PAGE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {BUSINESS_PAGE_KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-xs font-bold text-[#43536b]">
                Categoria
                <select name="categoria" defaultValue={params.categoria ?? ''} className={campo}>
                  <option value="">Todas</option>
                  {categorias.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1 text-xs font-bold text-[#43536b]">
                Cidade
                <select name="cidade" defaultValue={params.cidade ?? ''} className={campo}>
                  <option value="">Todas</option>
                  {cidadesComPagina.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid min-w-0 content-end gap-1 text-sm font-bold text-[#43536b]">
                <label className="flex min-h-9 items-center gap-2">
                  <input
                    type="checkbox"
                    name="beneficio"
                    value="1"
                    defaultChecked={params.beneficio === '1'}
                    className="h-5 w-5"
                  />
                  Com benefício
                </label>
                <label className="flex min-h-9 items-center gap-2">
                  <input
                    type="checkbox"
                    name="sus"
                    value="1"
                    defaultChecked={params.sus === '1'}
                    className="h-5 w-5"
                  />
                  Atende pelo SUS
                </label>
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-4">
                <button className={linkPrimario}>Filtrar</button>
                {filtrando && (
                  <Link href="/business" className={linkAcao}>
                    Limpar
                  </Link>
                )}
              </div>
            </form>
          </section>

          {!filtrando && sorteada && (
            <section className="min-w-0 rounded-3xl border-2 border-[#c9a44c] bg-white p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#8a6d2f]">
                Conheça · sorteada a cada visita
              </p>
              <Link
                href={`/business/${sorteada.id}`}
                className="mt-3 flex min-w-0 items-center gap-3"
              >
                <LogoPagina page={sorteada} tamanho={64} />
                <div className="min-w-0">
                  <p className="font-display break-words text-xl font-bold text-[#0b1f3a]">
                    {sorteada.nome}
                  </p>
                  <p className="text-sm text-[#43536b]">
                    {sorteada.linhaFornecimento ??
                      sorteada.categoria ??
                      BUSINESS_PAGE_KIND_LABELS[sorteada.tipo]}
                  </p>
                </div>
              </Link>
            </section>
          )}

          {!filtrando && novos.length > 0 && (
            <section className={card}>
              <h2 className={subtitulo}>Novos no VL6 Business</h2>
              <div className="mt-3 flex min-w-0 gap-3 overflow-x-auto pb-2">
                {novos.map((p) => (
                  <Link
                    key={p.id}
                    href={`/business/${p.id}`}
                    className="flex w-36 shrink-0 flex-col items-center gap-2 rounded-2xl bg-[#fbf8f0] p-3 text-center"
                  >
                    <LogoPagina page={p} tamanho={52} />
                    <span className="line-clamp-2 text-sm font-bold text-[#0b1f3a]">{p.nome}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="grid min-w-0 gap-3">
            <h2 className={subtitulo}>
              {filtrando
                ? `${resultados.length} resultado${resultados.length === 1 ? '' : 's'}`
                : 'Todos'}
            </h2>
            {resultados.length === 0 ? (
              <p className={vazio}>
                Nada encontrado. Tente outra palavra ou{' '}
                <Link href="/business/meu-espaco" className="font-bold underline">
                  cadastre onde você trabalha
                </Link>
                .
              </p>
            ) : (
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 xl:grid-cols-3">
                {resultados.map((p) => (
                  <CartaoPagina key={p.id} page={p} irmaos={irmaosPorPagina.get(p.id)?.size ?? 0} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {aba === 'vagas' && (
        <section className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={subtitulo}>Vagas abertas</h2>
            <Link href="/business/meu-espaco#publicar-vaga" className={linkAcao}>
              Publicar vaga
            </Link>
          </div>
          {vagas.length === 0 ? (
            <p className={vazio}>Nenhuma vaga aberta agora.</p>
          ) : (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
              {vagas.map((v) => (
                <Link
                  key={v.id}
                  href={`/business/vagas/${v.id}`}
                  className={`${card} hover:border-[#c9a44c]`}
                >
                  <span className={etiqueta}>{JOB_TYPE_LABELS[v.tipoVaga]}</span>
                  <p className="font-display mt-2 text-xl font-bold text-[#0b1f3a]">{v.titulo}</p>
                  <p className="text-sm text-[#43536b]">
                    {v.empresaNome} · {v.cidade ?? 'Cidade a combinar'} ·{' '}
                    {JOB_MODE_LABELS[v.modalidade]}
                  </p>
                  <p className="mt-1 text-xs text-[#5b6472]">
                    Inscrições até{' '}
                    {v.prazo.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                    {v.aceitaIndicados ? ' · aceita indicados dos Irmãos' : ''}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {aba === 'curriculos' && (
        <section className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={subtitulo}>Currículos</h2>
            <Link href="/business/curriculo" className={linkAcao}>
              Meu currículo
            </Link>
          </div>
          <p className={texto}>
            Dos Irmãos e dos indicados por eles. Contato do indicado sempre passa pelo Irmão.
          </p>
          {curriculos.length === 0 ? (
            <p className={vazio}>Nenhum currículo cadastrado ainda.</p>
          ) : (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
              {curriculos.map((r) => {
                const dono = nomeIrmao.get(r.ownerMemberId);
                const nome =
                  r.tipo === 'indicado' ? (r.indicadoNome ?? 'Indicado') : (dono?.nome ?? 'Irmão');
                const mostraDisp = canSeeAvailability(
                  r,
                  publicaVagas || r.ownerMemberId === actor?.memberId,
                );
                return (
                  <Link
                    key={r.id}
                    href={`/business/curriculos/${r.id}`}
                    className={`${card} flex gap-3 hover:border-[#c9a44c]`}
                  >
                    <Iniciais nome={nome} fotoUrl={r.tipo === 'irmao' ? dono?.fotoUrl : null} />
                    <div className="min-w-0">
                      <p className="break-words font-extrabold text-[#0b1f3a]">{nome}</p>
                      <p className="text-sm text-[#43536b]">
                        {r.titulo ?? dono?.profissao ?? 'Currículo'}
                      </p>
                      {r.tipo === 'indicado' && (
                        <p className="text-xs text-[#5b6472]">
                          {r.indicadoParentesco ?? 'Indicado'} de {dono?.nome ?? 'um Irmão'}
                        </p>
                      )}
                      {mostraDisp && (
                        <span className={`${etiqueta} mt-2`}>
                          {AVAILABILITY_LABELS[r.disponibilidade]}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
      <p className="text-xs text-[#5b6472]">
        <span className={selo}>Regras</span> Sem avaliações entre Irmãos. Órgão público mostra só
        onde o Irmão trabalha. Denúncias vão para a Administração.
      </p>
    </div>
  );
}
