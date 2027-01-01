import Link from '@/components/link';
import { CONTATO } from '../lib/institutional-content';
import type { PublicBiographyView } from '../lib/public-biography-view';
import { ExVeneravelHistoria } from './ex-veneravel-historia';
import { ExVeneravelLink } from './ex-veneravel-link';
import { FotoPublica } from './foto-publica';
import { PublicGestaoAdministracao } from './public-gestao';
import { PublicShare } from './public-share';

/** "Venerável Mestre" para quem conduz a Loja hoje. */
export function rotuloDo(view: PublicBiographyView): 'Venerável' | 'Ex-Venerável' {
  return view.atual ? 'Venerável' : 'Ex-Venerável';
}

/** Nascimento e partida, só quando o bloco de datas foi publicado. */
function datasDe(bio: PublicBiographyView): string | null {
  if (!bio.datas) return null;
  if (bio.inMemoriam) {
    return [bio.datas.nascimento, bio.datas.falecimento].filter(Boolean).join(' · ') || null;
  }
  return bio.datas.nascimento ? `Nascido em ${bio.datas.nascimento}` : null;
}

/** Foto ao lado do nome: o alto da ficha, no pop-up e na página. */
export function ExVeneravelTopo({
  bio,
  titulo: Titulo,
  tituloId,
}: {
  bio: PublicBiographyView;
  titulo: 'h1' | 'h2';
  tituloId?: string;
}) {
  const datas = datasDe(bio);
  return (
    <div className="vl6-ficha-topo">
      <FotoPublica
        key={bio.slug}
        nome={bio.nome}
        fotoUrl={bio.fotoUrl}
        className="vl6-exv-foto vl6-ficha-foto"
        largura={800}
        prioridade
      />
      <div className="min-w-0">
        <p className="vl6-eyebrow">{rotuloDo(bio)} Mestre</p>
        <Titulo id={tituloId} className="vl6-h1">
          {bio.nome}
        </Titulo>
        {bio.atual ? (
          <>
            <p className="vl6-lead" style={{ marginTop: 14 }}>
              Gestão {bio.atual.nome}
            </p>
            <p className="vl6-ficha-lema">“{bio.atual.lema}”</p>
          </>
        ) : null}
        {bio.gestoes.length ? (
          <p className="vl6-lead" style={{ marginTop: bio.atual ? 8 : 14 }}>
            Conduziu {bio.atual ? 'também ' : ''}a Loja na
            {bio.gestoes.length > 1 ? 's Gestões' : ' Gestão'}{' '}
            {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}.
          </p>
        ) : null}
        {datas ? <p className="mt-2 text-[15px] text-[#5f5a4b]">{datas}</p> : null}
        {bio.datas?.cidadeNatal ? (
          <p className="mt-1 text-[15px] text-[#5f5a4b]">Natural de {bio.datas.cidadeNatal}</p>
        ) : null}
        {bio.inMemoriam ? (
          <span className="vl6-bio-mem">In Memoriam · Partiu para o Oriente Eterno</span>
        ) : null}
      </div>
    </div>
  );
}

/** O convite fica dentro da Biografia fechada: só aparece a quem a abre. */
function ConviteAContribuir({ nome }: { nome: string }) {
  return (
    <div className="vl6-bio-sec vl6-bio-constr">
      <p>
        Ainda estamos reunindo a história deste Irmão. Fotos, documentos e lembranças ajudam a
        completar esta página.
      </p>
      <a
        href={`${CONTATO.whatsappHref}?text=${encodeURIComponent(
          `Olá! Tenho informações, fotos ou documentos sobre o Irmão ${nome}, Ex-Venerável da Verdadeira Luz nº 06, para a biografia no site.`,
        )}`}
        target="_blank"
        rel="noreferrer"
        className="vl6-btn vl6-btn-gold"
      >
        Contribuir
      </a>
      <p className="vl6-bio-note" style={{ marginTop: 12 }}>
        A conversa abre no WhatsApp da Loja,{' '}
        <span className="whitespace-nowrap">{CONTATO.telefone}</span>.
      </p>
    </div>
  );
}

/**
 * O miolo da ficha do Venerável, igual no pop-up da Galeria de Honra e na
 * página própria (Luís, 31/12/2026). A biografia vem primeiro, aberta, e a
 * Gestão no mesmo quadro da Gestão atual. Sem biografia, o convite a
 * contribuir fica fechado e só o Irmão logado o vê.
 */
export function ExVeneravelFicha({
  bio,
  anterior,
  posterior,
  irmaoLogado,
  onAbrir,
}: {
  bio: PublicBiographyView;
  anterior: PublicBiographyView | null;
  posterior: PublicBiographyView | null;
  /** O convite a contribuir é só do Portal fechado (Luís, 31/12/2026). */
  irmaoLogado: boolean;
  onAbrir?: (slug: string, href: string) => void;
}) {
  const plural = bio.gestoes.length > 1;
  return (
    <>
      <div className="vl6-ficha-miolo">
        <ExVeneravelHistoria bio={bio} />
        {irmaoLogado && !bio.publicada ? (
          <details key={bio.slug} className="vl6-bio-abre">
            <summary>Biografia</summary>
            <ConviteAContribuir nome={bio.nome} />
          </details>
        ) : null}
        {bio.gestoes.map((gestao) => (
          <section key={gestao.slug} id={`gestao-${gestao.slug}`} className="vl6-ancora">
            <div className="vl6-bio-sec vl6-ficha-gestao">
              <h2>{plural || bio.atual ? `Gestão ${gestao.nome}` : 'A Gestão que ele conduziu'}</h2>
              <p>
                {gestao.periodo}
                {gestao.nota ? ` ${gestao.nota}` : ''}
              </p>
            </div>
            <PublicGestaoAdministracao gestao={gestao} onAbrir={onAbrir} />
          </section>
        ))}
        {bio.fontes ? <p className="vl6-bio-fontes">Fontes: {bio.fontes}</p> : null}
      </div>
      <nav className="vl6-ficha-nav" aria-label="Outros Ex-Veneráveis">
        {anterior ? (
          <ExVeneravelLink slug={anterior.slug} onAbrir={onAbrir} className="vl6-btn vl6-btn-ghost">
            ‹ {anterior.gestoes[0]!.nome}
          </ExVeneravelLink>
        ) : null}
        {onAbrir ? null : (
          <Link href="/inicio/gestoes#galeria-de-honra" className="vl6-btn">
            Galeria de Honra
          </Link>
        )}
        {posterior ? (
          <ExVeneravelLink
            slug={posterior.slug}
            onAbrir={onAbrir}
            className="vl6-btn vl6-btn-ghost"
          >
            {posterior.gestoes[0]!.nome} ›
          </ExVeneravelLink>
        ) : (
          <Link href="/inicio/gestao" className="vl6-btn vl6-btn-ghost">
            Gestão atual ›
          </Link>
        )}
      </nav>
      <PublicShare
        path={`/ex-veneraveis/${bio.slug}`}
        titulo={`${bio.nome} · ${rotuloDo(bio)} · Verdadeira Luz nº 06`}
      />
    </>
  );
}
