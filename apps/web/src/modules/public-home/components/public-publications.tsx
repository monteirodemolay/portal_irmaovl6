import Link from '@/components/link';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { PublicPageHeader, formatPublicDate } from '@/modules/public-home/components/public-shell';
import type { PublicPublication } from '@/modules/member-publication/lib/load-public-publications';

const BASE = '/inicio/publicacoes';

function Cartao({ p }: { p: PublicPublication }) {
  return (
    <Link href={`${BASE}/${p.slug}`} className="vl6-card vl6-lift flex flex-col no-underline">
      {p.temCapa ? (
        <img
          src={`/api/publicacoes/${p.id}/arquivo?tipo=capa`}
          alt=""
          className="aspect-[16/9] w-full object-cover"
          loading="lazy"
        />
      ) : null}
      <div className="flex flex-col gap-2 p-5">
        <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#9a7424]">
          {p.tipoRotulo}
        </span>
        <span
          className="text-[25px] font-bold leading-tight text-[#13234f]"
          style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
        >
          {p.titulo}
        </span>
        {p.resumo ? (
          <span className="text-[15px] leading-relaxed text-[#4a4c5c]">{p.resumo}</span>
        ) : null}
        <span className="text-sm font-bold text-[#33384d]">{p.autores.join(', ')}</span>
      </div>
    </Link>
  );
}

function Estante({
  titulo,
  texto,
  itens,
}: {
  titulo: string;
  texto: string;
  itens: PublicPublication[];
}) {
  if (itens.length === 0) return null;
  return (
    <section className="mt-12 first:mt-0">
      <h2 className="vl6-h2">{titulo}</h2>
      <p className="vl6-lead">{texto}</p>
      <div className="mt-6 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((p) => (
          <Cartao key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
}

/** Produções dos Irmãos: só o que foi aprovado para o site. */
export function PublicPublicationsList({ itens }: { itens: PublicPublication[] }) {
  return (
    <>
      <PublicPageHeader
        crumb="Produções dos Irmãos"
        eyebrow="Conhecimento e fraternidade"
        titulo="Produções dos Irmãos"
        resumo="Textos, estudos e obras que os Irmãos da Verdadeira Luz escolheram compartilhar com a sociedade."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          {itens.length === 0 ? (
            <p className="vl6-lead">As primeiras produções dos Irmãos aparecem aqui em breve.</p>
          ) : (
            <>
              <Estante
                titulo="Conhecimento maçônico"
                texto="Textos de divulgação: história, filantropia e valores da Ordem."
                itens={itens.filter((p) => p.estante === 'maconico')}
              />
              <Estante
                titulo="Conhecimento geral"
                texto="A vida profissional, acadêmica e cultural dos Irmãos."
                itens={itens.filter((p) => p.estante === 'geral')}
              />
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function PublicPublicationDetail({
  p,
  outras,
}: {
  p: PublicPublication;
  outras: PublicPublication[];
}) {
  return (
    <>
      <section className="vl6-head" style={{ paddingBottom: 40 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          <p className="vl6-crumb">
            <Link href="/inicio">Início</Link> › <Link href={BASE}>Produções dos Irmãos</Link>
          </p>
          <p className="vl6-eyebrow">
            {p.estanteRotulo} · {p.tipoRotulo}
            {p.dataIso ? ` · ${formatPublicDate(p.dataIso)}` : ''}
          </p>
          <h1 className="vl6-h1" style={{ fontSize: 'clamp(34px, 5vw, 52px)' }}>
            {p.titulo}
          </h1>
          {p.subtitulo ? (
            <p
              className="mt-6 text-[23px] italic leading-relaxed text-[#4a4c5c]"
              style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
            >
              {p.subtitulo}
            </p>
          ) : null}
          <p className="mt-8 text-[15px] text-[#4a4c5c]">
            Por <strong className="text-[#13234f]">{p.autores.join(', ')}</strong>
          </p>
        </div>
      </section>
      <section style={{ paddingBlock: 48 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          {p.temCapa ? (
            <img
              src={`/api/publicacoes/${p.id}/arquivo?tipo=capa`}
              alt=""
              className="mb-10 w-full rounded-2xl object-contain"
              style={{ maxHeight: 560 }}
            />
          ) : null}
          {p.html ? (
            <div className="vl6-artigo" dangerouslySetInnerHTML={{ __html: p.html }} />
          ) : null}
          {p.temArquivo ? (
            <p className="mt-6">
              <a
                href={`/api/publicacoes/${p.id}/arquivo`}
                target="_blank"
                rel="noreferrer"
                className="vl6-btn"
              >
                Ler o PDF{p.arquivoNome ? `: ${p.arquivoNome}` : ''}
              </a>
            </p>
          ) : null}
          {p.linkExterno ? (
            <p className="mt-6">
              <a href={p.linkExterno} target="_blank" rel="noreferrer noopener" className="vl6-btn">
                Abrir a publicação
              </a>
              {p.isbnDoi ? <span className="ml-3 text-sm text-[#4a4c5c]">{p.isbnDoi}</span> : null}
            </p>
          ) : null}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={BASE} className="vl6-btn vl6-btn-ghost">
              Todas as produções
            </Link>
            <PublicShare path={`${BASE}/${p.slug}`} titulo={p.titulo} />
          </div>
        </div>
      </section>
      {outras.length > 0 ? (
        <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 56 }}>
          <div className="vl6-wrap" style={{ maxWidth: 980 }}>
            <h2 className="vl6-h2">Do mesmo autor</h2>
            <div className="mt-6 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
              {outras.map((o) => (
                <Cartao key={o.id} p={o} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Lista curta para o pop-up do Ex-Venerável (só as aprovadas dele). */
export function PublicacoesDoExVeneravel({
  itens,
  aoNavegar,
}: {
  itens: PublicPublication[];
  aoNavegar?: string;
}) {
  if (itens.length === 0) return null;
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {itens.map((p) => (
        <li key={p.id}>
          <Link
            href={`${aoNavegar ?? BASE}/${p.slug}`}
            className="vl6-card flex flex-col gap-1 p-4 no-underline"
          >
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#9a7424]">
              {p.estanteRotulo} · {p.tipoRotulo}
            </span>
            <span
              className="text-[21px] font-bold leading-tight text-[#13234f]"
              style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
            >
              {p.titulo}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
