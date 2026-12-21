import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  PUBLICATION_SHELF_LABELS,
  PUBLICATION_TYPE_LABELS,
  canModeratePublications,
  canViewPublicationInPortal,
  publicationAudienceLabel,
  renderPublicationText,
  resolvePublicationViewer,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { FotoIrmao } from '../../foto-irmao';
import { card, linkAcao, linkPrimario, safe, vazio } from '../../etapa2-ui';
import {
  SeloEstante,
  textoPublicacao,
} from '@/modules/member-publication/components/publication-card';
import { SituacaoBotoes } from '@/modules/member-publication/components/situacao-botoes';
import { publicacoesDaLoja } from '@/modules/member-publication/lib/publicacoes-da-loja';
import {
  PUBLICACOES_PATH,
  carregarAutores,
  dataCurta,
  situacaoParaAutor,
  toPublicationCard,
} from '@/modules/member-publication/lib/publication-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicação · Portal do Irmão · Verdadeira Luz nº 06' };

export default async function PublicacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { id } = await params;
  const container = createServerContainer();
  const [pub, viewer] = await Promise.all([
    safe(() => container.repositories.memberPublication.findById(id)),
    resolvePublicationViewer({ memberRepository: container.repositories.member }, ctx),
  ]);
  if (!pub || pub.tenantId !== ctx.tenantId || !canViewPublicationInPortal(pub, viewer)) notFound();

  const ehAutor = viewer.memberId === pub.autorMemberId;
  const moderador = canModeratePublications(ctx);
  const [autores, evento, todas] = await Promise.all([
    carregarAutores(container, [pub]),
    pub.eventId ? safe(() => container.repositories.event.findById(pub.eventId!)) : null,
    safe(() => publicacoesDaLoja(ctx.tenantId)),
  ]);
  const cartao = toPublicationCard(pub, autores);
  const doMesmoAutor = (todas ?? [])
    .filter(
      (p) =>
        p.id !== pub.id &&
        p.autorMemberId === pub.autorMemberId &&
        p.situacao === 'publicado' &&
        canViewPublicationInPortal(p, { ...viewer, podeModerar: false }),
    )
    .slice(0, 5);
  const html = renderPublicationText(pub.texto);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <article className={`${card} flex flex-col gap-4 sm:p-8`}>
        <Link href={PUBLICACOES_PATH} className="text-sm font-extrabold text-[#8a6a1f]">
          Voltar às Publicações
        </Link>
        <div className="flex flex-wrap gap-2">
          <SeloEstante estante={pub.estante} rotulo={PUBLICATION_SHELF_LABELS[pub.estante]} />
          <span className="rounded-md border border-[#c9a54a] px-2 py-0.5 text-xs font-extrabold">
            {PUBLICATION_TYPE_LABELS[pub.tipo]}
          </span>
          <span className="rounded-md bg-[#f7f1df] px-2 py-0.5 text-xs font-extrabold text-[#8a6a1f]">
            {publicationAudienceLabel(pub)}
          </span>
        </div>
        <h1 className="font-display m-0 text-[34px] font-bold leading-tight text-[#0b1f3a] sm:text-[42px]">
          {pub.titulo}
        </h1>
        {pub.subtitulo ? <p className="m-0 text-lg text-[#43536b]">{pub.subtitulo}</p> : null}
        <div className="flex flex-wrap items-center gap-3 border-y border-[#efe8d6] py-3 text-[15px] text-[#43536b]">
          {cartao.autores.map((a) => (
            <Link
              key={a.id}
              href={a.href}
              className="inline-flex items-center gap-2 font-extrabold text-[#0b1f3a]"
            >
              <FotoIrmao nome={a.nome} fotoUrl={a.fotoUrl} tamanho="pequena" />
              Ir∴ {a.nome}
            </Link>
          ))}
          {pub.coautoresExternos.length > 0 ? (
            <span>com {pub.coautoresExternos.join(', ')}</span>
          ) : null}
          <span className="w-full text-sm">
            {evento ? (
              <>
                Apresentada em{' '}
                <Link href={`/eventos/${evento.id}`} className="font-bold text-[#8a6a1f]">
                  {evento.titulo}, {dataCurta(new Date(evento.dataInicio).toISOString())}
                </Link>
                {' · '}
              </>
            ) : null}
            {cartao.dataIso ? `Publicada em ${dataCurta(cartao.dataIso)}` : null}
          </span>
        </div>
        {pub.capaUrl ? (
          <img
            src={`/api/publicacoes/${pub.id}/arquivo?tipo=capa`}
            alt=""
            className="max-h-[420px] w-full rounded-2xl object-cover"
          />
        ) : null}
        {pub.formato === 'texto' ? (
          <div className={textoPublicacao} dangerouslySetInnerHTML={{ __html: html }} />
        ) : null}
        {pub.formato === 'pdf' && pub.arquivoUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4dcc6] p-4">
            <div>
              <p className="m-0 font-extrabold text-[#0b1f3a]">
                {pub.arquivoNome || 'Arquivo em PDF'}
              </p>
              <p className="m-0 mt-1 text-sm text-[#5b6472]">
                Abre com a mesma regra de quem pode ver.
              </p>
            </div>
            <a
              href={`/api/publicacoes/${pub.id}/arquivo`}
              target="_blank"
              rel="noreferrer"
              className={linkPrimario}
            >
              Abrir o PDF
            </a>
          </div>
        ) : null}
        {pub.formato === 'link' && pub.linkExterno ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4dcc6] p-4">
            <div>
              <p className="m-0 font-extrabold text-[#0b1f3a]">Publicado fora do Portal</p>
              {pub.isbnDoi ? (
                <p className="m-0 mt-1 text-sm text-[#5b6472]">{pub.isbnDoi}</p>
              ) : null}
            </div>
            <a
              href={pub.linkExterno}
              target="_blank"
              rel="noreferrer noopener"
              className={linkPrimario}
            >
              Abrir o link
            </a>
          </div>
        ) : null}
        {pub.etiquetas.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {pub.etiquetas.map((e) => (
              <Link
                key={e}
                href={`${PUBLICACOES_PATH}?q=${encodeURIComponent(e)}`}
                className="rounded-full border border-[#e4dcc6] px-3 py-1 text-sm text-[#0b1f3a]"
              >
                {e}
              </Link>
            ))}
          </div>
        ) : null}
      </article>

      <aside className="flex min-w-0 flex-col gap-4">
        {ehAutor || moderador ? (
          <section className={card}>
            <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
              {ehAutor ? 'SÓ PARA O AUTOR' : 'MODERAÇÃO'}
            </p>
            <p className="m-0 mt-2 text-[15px] text-[#43536b]">{situacaoParaAutor(cartao)}</p>
            {pub.site.status === 'devolvido' && pub.site.motivo ? (
              <p className={vazio}>Motivo da devolução: {pub.site.motivo}</p>
            ) : null}
            <div className="mt-3 flex flex-col gap-2">
              <Link href={`${PUBLICACOES_PATH}/${pub.id}/editar`} className={linkPrimario}>
                Editar
              </Link>
              <SituacaoBotoes
                id={pub.id}
                situacao={pub.situacao}
                podeExcluir={ehAutor || moderador}
              />
            </div>
          </section>
        ) : null}
        {doMesmoAutor.length > 0 ? (
          <section className={card}>
            <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
              DO MESMO AUTOR
            </p>
            <ul className="m-0 mt-2 grid gap-2 pl-5 text-[15px]">
              {doMesmoAutor.map((p) => (
                <li key={p.id}>
                  <Link href={`${PUBLICACOES_PATH}/${p.id}`} className="font-bold text-[#0b1f3a]">
                    {p.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <Link href={PUBLICACOES_PATH} className={linkAcao}>
          Todas as publicações
        </Link>
      </aside>
    </div>
  );
}
