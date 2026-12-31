import Link from '@/components/link';
import { CONTATO } from '../lib/institutional-content';
import type { PublicBiographyView } from '../lib/public-biography-view';
import { ExVeneravelHistoria } from './ex-veneravel-historia';
import { ExVeneravelLink } from './ex-veneravel-link';
import { FotoPublica } from './foto-publica';
import { PublicGestaoAdministracao } from './public-gestao';
import { PublicShare } from './public-share';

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
        <p className="vl6-eyebrow">Ex-Venerável Mestre</p>
        <Titulo id={tituloId} className="vl6-h1">
          {bio.nome}
        </Titulo>
        <p className="vl6-lead" style={{ marginTop: 14 }}>
          Conduziu a Loja na{bio.gestoes.length > 1 ? 's Gestões' : ' Gestão'}{' '}
          {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}.
        </p>
        {datas ? <p className="mt-2 text-[15px] text-[#5f5a4b]">{datas}</p> : null}
        {bio.datas?.cidadeNatal && !bio.vida ? (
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
 * O miolo da ficha do Ex-Venerável, igual no pop-up da Galeria de Honra e
 * na página própria (modelo escolhido por Luís em 31/12/2026). A biografia
 * fica fechada e abre ao tocar; a Gestão aparece no mesmo quadro da Gestão
 * atual, e cada Vigilante que também foi Venerável leva à ficha dele.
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
  const temBiografia = bio.publicada || Boolean(bio.publicacoes?.length) || irmaoLogado;
  return (
    <>
      <div className="vl6-ficha-miolo">
        {bio.caminho.length ? (
          <section className="vl6-bio-sec">
            <h2>Trajetória maçônica</h2>
            <ol className="vl6-passos">
              {bio.caminho.map((passo) => (
                <li
                  key={`${passo.cargo}-${passo.gestao}`}
                  className={passo.veneralato ? 'vl6-passo-malhete' : undefined}
                >
                  {passo.cargo} <span>{passo.gestao}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        {temBiografia ? (
          <details key={bio.slug} className="vl6-bio-abre">
            <summary>Biografia</summary>
            <ExVeneravelHistoria bio={bio} />
            {irmaoLogado && !bio.publicada ? <ConviteAContribuir nome={bio.nome} /> : null}
          </details>
        ) : null}
        {bio.gestoes.map((gestao) => (
          <section key={gestao.slug} id={`gestao-${gestao.slug}`} className="vl6-ancora">
            <div className="vl6-bio-sec vl6-ficha-gestao">
              <h2>{plural ? `Gestão ${gestao.nome}` : 'A Gestão que ele conduziu'}</h2>
              <p>
                {gestao.periodo}
                {gestao.nota ? ` ${gestao.nota}` : ''}
              </p>
            </div>
            <PublicGestaoAdministracao gestao={gestao} onAbrir={onAbrir} />
          </section>
        ))}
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
        titulo={`${bio.nome} · Ex-Venerável · Verdadeira Luz nº 06`}
      />
    </>
  );
}
