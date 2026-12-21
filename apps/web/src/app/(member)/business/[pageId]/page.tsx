import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  ACTIVITY_ROLE_LABELS,
  BUSINESS_PAGE_KIND_LABELS,
  LOCATION_KIND_LABELS,
  atendeSus,
  benefitHeadline,
  hasPermission,
  isActiveActivity,
  isJobOpen,
  isLivePage,
  isPublicKind,
  type BusinessActivity,
} from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot, getIrmaosResumo, type IrmaoResumo } from '@/lib/business/snapshot';
import { denunciarAction } from '@/modules/business/actions/business-actions';
import { FormBusiness } from '@/modules/business/components/form-status';
import {
  Iniciais,
  LogoPagina,
  instagramHref,
  whatsappHref,
  youtubeEmbed,
} from '@/modules/business/components/pieces';
import { ContarVisita, StatLink } from '@/modules/business/components/stat-link';
import {
  botaoOuro,
  botaoPrimario,
  botaoSecundario,
  campo,
  card,
  etiqueta,
  etiquetaAzul,
  subtitulo,
  vazio,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';

const linhaInfo = 'grid min-w-0 grid-cols-[7.5rem_minmax(0,1fr)] gap-2 text-sm';

/**
 * Página do VL6 Business (tela 2 da especificação v3): um modelo único em
 * três formatos, Empresa (com vitrine), Profissional liberal ("Onde
 * atendo") e Órgão público (só onde o Irmão trabalha, sem preço nem
 * benefício). Seções vazias não aparecem para quem visita.
 */
export default async function BusinessPaginaPage({
  params,
}: {
  params: Promise<{ pageId: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) notFound();
  const { pageId } = await params;
  const [snap, irmaos, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    getIrmaosResumo(ctx.tenantId),
    resolverActor(session),
  ]);
  const page = snap.pages.find((p) => p.id === pageId);
  const admin = hasPermission(ctx, 'member:manage');
  if (!page || (!isLivePage(page) && !admin)) notFound();

  const porId = new Map(irmaos.map((i) => [i.id, i]));
  const ativas = snap.activities.filter(isActiveActivity);
  const vinculadas = ativas.filter((a) => a.pageId === page.id);
  const atendemAqui = ativas.filter(
    (a) => a.pageId !== page.id && a.locais.some((l) => l.pageId === page.id),
  );
  const historico = snap.activities.filter(
    (a) => a.deletedAt === null && a.encerrada && a.pageId === page.id,
  );
  const podeEditar =
    admin ||
    page.criadaPorMemberId === actor?.memberId ||
    vinculadas.some((a) => a.memberId === actor?.memberId);
  const publico = isPublicKind(page.tipo);
  const profissional = page.tipo === 'profissional' ? (vinculadas[0] ?? null) : null;
  const vagas = snap.jobs.filter((j) => j.pageId === page.id && isJobOpen(j, new Date()));
  const beneficio = benefitHeadline(page);
  const zap = whatsappHref(page.whatsapp, `Olá! Vi ${page.nome} no VL6 Business.`);
  const produtos = page.produtos.filter((p) => p.publicado);
  const unidadeNome = new Map(page.unidades.map((u) => [u.id, u.nome]));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <ContarVisita pageId={page.id} />
      <Link href="/business" className="w-fit text-sm font-bold text-[#43536b] underline">
        ← VL6 Business
      </Link>
      {!isLivePage(page) && (
        <p className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm font-bold text-[#8a1c1c]">
          Esta página foi retirada do ar pela Administração.
        </p>
      )}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-4">
          <section className="min-w-0 overflow-hidden rounded-3xl bg-[#0b1f3a] text-white">
            <div className="flex min-w-0 items-center gap-4 p-5 sm:p-6">
              <LogoPagina page={page} tamanho={76} />
              <div className="min-w-0">
                <span className={publico ? etiquetaAzul : etiqueta}>
                  {[BUSINESS_PAGE_KIND_LABELS[page.tipo], page.categoria]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <h1 className="font-display mt-2 break-words text-2xl font-bold leading-tight sm:text-3xl">
                  {page.nome}
                </h1>
                <p className="text-sm text-[#d9e0ec]">
                  {[
                    page.cidade && page.uf ? `${page.cidade}/${page.uf}` : page.cidade,
                    page.horario,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
            {page.linhaFornecimento && (
              <p className="mx-5 mb-5 rounded-2xl bg-white/10 px-4 py-3 text-sm sm:mx-6">
                <b className="text-[#f3d98b]">O que oferece:</b> {page.linhaFornecimento}
              </p>
            )}
          </section>

          {profissional && (
            <section className={card}>
              <h2 className={subtitulo}>{profissional.ocupacao}</h2>
              <div className="mt-2 grid gap-1.5">
                {profissional.registroProfissional && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Registro</span>
                    <b>{profissional.registroProfissional}</b>
                  </div>
                )}
                {profissional.especialidades && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Especialidades</span>
                    <b>{profissional.especialidades}</b>
                  </div>
                )}
                {profissional.convenios && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Convênios</span>
                    <b>{profissional.convenios}</b>
                  </div>
                )}
              </div>
              {profissional.locais.length > 0 && <OndeAtendo activity={profissional} />}
            </section>
          )}

          {(page.sobre ||
            page.fundacao ||
            page.regioesAtendidas ||
            page.diferenciais ||
            page.missao) && (
            <section className={card}>
              <h2 className={subtitulo}>Sobre</h2>
              {page.sobre && (
                <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#1b2340]">
                  {page.sobre}
                </p>
              )}
              <div className="mt-3 grid gap-1.5">
                {page.fundacao && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Fundação</span>
                    <b>{page.fundacao}</b>
                  </div>
                )}
                {page.regioesAtendidas && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Atende em</span>
                    <b>{page.regioesAtendidas}</b>
                  </div>
                )}
                {page.diferenciais && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Diferenciais</span>
                    <b>{page.diferenciais}</b>
                  </div>
                )}
                {page.missao && (
                  <div className={linhaInfo}>
                    <span className="text-[#5b6472]">Missão</span>
                    <b>{page.missao}</b>
                  </div>
                )}
              </div>
            </section>
          )}

          {page.portfolio.length > 0 && (
            <section className="grid min-w-0 gap-2">
              <h2 className={subtitulo}>Portfólio</h2>
              <div className="grid min-w-0 auto-cols-[78%] grid-flow-col gap-3 overflow-x-auto pb-2 sm:auto-cols-[45%] lg:grid-flow-row lg:grid-cols-3 lg:overflow-visible">
                {page.portfolio.map((item) => {
                  const embed = item.tipo === 'video' ? youtubeEmbed(item.url) : null;
                  return (
                    <figure
                      key={item.id}
                      className="min-w-0 rounded-3xl border border-[#e7dfca] bg-white p-3"
                    >
                      {embed ? (
                        <iframe
                          src={embed}
                          title={item.titulo}
                          className="aspect-video w-full rounded-2xl"
                          loading="lazy"
                          allow="accelerometer; encrypted-media; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <a href={item.url} target="_blank" rel="noopener noreferrer">
                          {}
                          <img
                            src={item.url}
                            alt={item.titulo}
                            loading="lazy"
                            className="aspect-[4/3] w-full rounded-2xl object-cover"
                          />
                        </a>
                      )}
                      <figcaption className="mt-2">
                        <b className="text-sm text-[#0b1f3a]">{item.titulo}</b>
                        <span className="block text-xs text-[#5b6472]">
                          {[item.descricao, item.ano].filter(Boolean).join(' · ')}
                        </span>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </section>
          )}

          {page.registros.length > 0 && (
            <section className={card}>
              <h2 className={subtitulo}>Registros e certificações</h2>
              <ul className="mt-2 grid gap-2">
                {page.registros.map((r) => (
                  <li
                    key={r.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0 break-words">
                      <b>{r.tipo}</b> {r.descricao}
                    </span>
                    <span className={etiqueta}>informado pelo Irmão</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-[#5b6472]">
                O Portal não confere documentos. Cada item é declarado pelo Irmão.
              </p>
            </section>
          )}

          {page.catalogoUrl && (
            <a
              href={page.catalogoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${card} flex items-center gap-3 hover:border-[#c9a44c]`}
            >
              <span className="grid h-14 w-12 shrink-0 place-items-center rounded-lg bg-[#b23b3b] text-xs font-extrabold text-white">
                PDF
              </span>
              <span className="min-w-0 flex-1">
                <b className="block break-words text-[#0b1f3a]">
                  {page.catalogoNome ?? 'Catálogo'}
                </b>
                <span className="text-xs text-[#5b6472]">Apresentação da empresa</span>
              </span>
              <span className={botaoSecundario}>Abrir</span>
            </a>
          )}

          {page.unidades.length > 0 && (
            <section className={card}>
              <h2 className={subtitulo}>Unidades</h2>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {page.unidades.map((u) => (
                  <li key={u.id}>
                    <b>{u.nome}</b>
                    {u.endereco ? ` · ${u.endereco}` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!publico && produtos.length > 0 && (
            <section className="grid min-w-0 gap-2">
              <h2 className={subtitulo}>Produtos e serviços</h2>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {produtos.map((p) => (
                  <div key={p.id} className={card}>
                    <b className="text-[#0b1f3a]">{p.nome}</b>
                    {p.descricao && <p className="text-sm text-[#43536b]">{p.descricao}</p>}
                    <p className="mt-1 font-extrabold text-[#0b1f3a]">
                      {p.preco !== null
                        ? p.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                        : 'Sob orçamento'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {page.equipe.length > 0 && (
            <section className={card}>
              <h2 className={subtitulo}>Equipe</h2>
              <ul className="mt-2 grid gap-1 text-sm">
                {page.equipe.map((e) => (
                  <li key={e.id}>
                    <b>{e.nome}</b>
                    {e.funcao ? ` · ${e.funcao}` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ListaIrmaos
            titulo={
              publico
                ? 'Irmãos que trabalham aqui'
                : page.tipo === 'profissional'
                  ? 'Irmão'
                  : 'Irmãos nesta página'
            }
            lista={vinculadas}
            porId={porId}
            unidadeNome={unidadeNome}
            mostrarSus={publico}
          />
          {atendemAqui.length > 0 && (
            <ListaIrmaos
              titulo="Profissionais que atendem aqui"
              lista={atendemAqui}
              porId={porId}
              unidadeNome={unidadeNome}
              mostrarSus
            />
          )}
          {publico && historico.length > 0 && (
            <section className={card}>
              <h2 className={subtitulo}>Já trabalharam aqui</h2>
              <p className="mt-1 text-sm text-[#43536b]">
                {historico
                  .map((a) => porId.get(a.memberId)?.nome)
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </section>
          )}

          {vagas.length > 0 && (
            <section className="grid gap-2">
              <h2 className={subtitulo}>Vagas abertas</h2>
              {vagas.map((v) => (
                <Link
                  key={v.id}
                  href={`/business/vagas/${v.id}`}
                  className={`${card} hover:border-[#c9a44c]`}
                >
                  <b className="font-display text-lg text-[#0b1f3a]">{v.titulo}</b>
                  <span className="block text-sm text-[#43536b]">
                    Inscrições até{' '}
                    {v.prazo.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  </span>
                </Link>
              ))}
            </section>
          )}
        </div>

        <aside className="grid min-w-0 gap-4 lg:sticky lg:top-4">
          {beneficio && (
            <section className="min-w-0 rounded-3xl border-2 border-[#c9a44c] bg-white p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#8a6d2f]">
                Benefício ao Irmão
              </p>
              <p className="font-display mt-1 text-3xl font-bold text-[#0b1f3a]">{beneficio}</p>
              {page.beneficio?.texto && (
                <p className="mt-1 text-sm text-[#43536b]">{page.beneficio.texto}</p>
              )}
              <Link href={`/business/${page.id}/beneficio`} className={`${botaoOuro} mt-3 w-full`}>
                Mostrar meu benefício
              </Link>
            </section>
          )}

          <section className={card}>
            <div className="grid gap-1.5">
              {page.telefone && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">Telefone</span>
                  <a className="font-bold" href={`tel:${page.telefone}`}>
                    {page.telefone}
                  </a>
                </div>
              )}
              {page.whatsapp && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">WhatsApp</span>
                  <b>{page.whatsapp}</b>
                </div>
              )}
              {page.email && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">E-mail</span>
                  <a className="break-all font-bold" href={`mailto:${page.email}`}>
                    {page.email}
                  </a>
                </div>
              )}
              {page.endereco && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">Endereço</span>
                  <b>{page.endereco}</b>
                </div>
              )}
              {page.site && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">Site</span>
                  <a
                    className="break-all font-bold underline"
                    href={page.site}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {page.site.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {page.cnpj && (
                <div className={linhaInfo}>
                  <span className="text-[#5b6472]">CNPJ</span>
                  <b>{page.cnpj}</b>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {zap && (
                <StatLink href={zap} pageId={page.id} chave="whatsapp" className={botaoPrimario}>
                  WhatsApp
                </StatLink>
              )}
              {page.email && (
                <StatLink
                  href={`mailto:${page.email}`}
                  pageId={page.id}
                  chave="mensagens"
                  className={botaoSecundario}
                  externo={false}
                >
                  E-mail
                </StatLink>
              )}
              {instagramHref(page.instagram) && (
                <a
                  href={instagramHref(page.instagram)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={botaoSecundario}
                >
                  Instagram
                </a>
              )}
              {!publico && (
                <Link href={`/business/${page.id}/cartao`} className={botaoSecundario}>
                  Compartilhar cartão
                </Link>
              )}
            </div>
            {!page.telefone && !page.whatsapp && !page.email && (
              <p className={vazio}>Contato ainda não informado.</p>
            )}
          </section>

          {podeEditar && (
            <section className="grid gap-2 rounded-3xl bg-[#f7f1df] p-4">
              <Link href={`/business/${page.id}/editar`} className={botaoPrimario}>
                Editar página
              </Link>
              <p className="text-xs text-[#5b6472]">
                Você pode editar porque está vinculado a esta página.
              </p>
            </section>
          )}

          <p className="text-xs text-[#5b6472]">
            {page.atualizadaPorNome
              ? `Atualizada por ${page.atualizadaPorNome} em `
              : 'Atualizada em '}
            {page.updatedAt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.
            Histórico guardado.
          </p>
          <details className="rounded-3xl border border-[#e7dfca] bg-white p-4">
            <summary className="cursor-pointer text-sm font-bold text-[#8a1c1c]">
              Denunciar esta página
            </summary>
            <FormBusiness
              action={denunciarAction}
              rotuloBotao="Enviar à Administração"
              className="mt-3 grid gap-2"
            >
              <input type="hidden" name="alvoTipo" value="pagina" />
              <input type="hidden" name="alvoId" value={page.id} />
              <textarea
                name="motivo"
                required
                minLength={5}
                className={`${campo} min-h-24`}
                placeholder="O que está fora das regras de uso?"
              />
            </FormBusiness>
          </details>
        </aside>
      </div>
    </div>
  );
}

function OndeAtendo({ activity }: { activity: BusinessActivity }) {
  return (
    <div className="mt-4 grid gap-2">
      <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#8a6d2f]">Onde atendo</h3>
      {activity.locais.map((l) => (
        <div key={l.id} className="rounded-2xl bg-[#fbf8f0] p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            {l.pageId ? (
              <Link
                href={`/business/${l.pageId}`}
                className="font-extrabold text-[#0b1f3a] underline"
              >
                {l.nome}
              </Link>
            ) : (
              <b className="text-[#0b1f3a]">{l.nome}</b>
            )}
            <span className={l.regime === 'publico' ? etiquetaAzul : etiqueta}>
              {l.regime === 'publico' ? 'Público (SUS)' : 'Particular ou convênio'}
            </span>
          </div>
          <p className="text-xs text-[#5b6472]">{LOCATION_KIND_LABELS[l.tipo]}</p>
          {l.regime === 'particular' ? (
            <p className="mt-1 text-[#43536b]">
              {[
                l.dias,
                l.horario,
                l.telefoneAgendamento ? `Agendamento: ${l.telefoneAgendamento}` : null,
                l.convenios ? `Convênios: ${l.convenios}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : (
            <p className="mt-1 text-[#43536b]">Marcação pelo canal oficial da unidade.</p>
          )}
        </div>
      ))}
    </div>
  );
}

function ListaIrmaos({
  titulo,
  lista,
  porId,
  unidadeNome,
  mostrarSus,
}: {
  titulo: string;
  lista: BusinessActivity[];
  porId: Map<string, IrmaoResumo>;
  unidadeNome: Map<string, string>;
  mostrarSus: boolean;
}) {
  if (lista.length === 0) return null;
  return (
    <section className="grid min-w-0 gap-2">
      <h2 className={subtitulo}>{titulo}</h2>
      {lista.map((a) => {
        const irmao = porId.get(a.memberId);
        if (!irmao) return null;
        const zap = a.telefonePessoalVisivel ? whatsappHref(irmao.whatsapp) : null;
        return (
          <div key={a.id} className={`${card} flex items-center gap-3`}>
            <Link href={`/irmaos/${irmao.id}`} aria-label={`Perfil de ${irmao.nome}`}>
              <Iniciais nome={irmao.nome} fotoUrl={irmao.fotoUrl} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                href={`/irmaos/${irmao.id}`}
                className="break-words font-extrabold text-[#0b1f3a] underline"
              >
                Ir. {irmao.nome}
              </Link>
              <p className="text-sm text-[#43536b]">
                {[
                  a.funcao ?? a.ocupacao,
                  a.setor,
                  a.unidadeId ? unidadeNome.get(a.unidadeId) : null,
                  ACTIVITY_ROLE_LABELS[a.como],
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {a.como === 'familia' && a.familiarNome && (
                <p className="text-xs text-[#5b6472]">Negócio da família · {a.familiarNome}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-2">
                {mostrarSus && atendeSus(a) && (
                  <span className={etiquetaAzul}>Atende pelo SUS</span>
                )}
                {zap ? (
                  <a
                    href={zap}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold underline"
                  >
                    WhatsApp do Irmão
                  </a>
                ) : (
                  <span className="text-xs text-[#5b6472]">Contato pela página</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
