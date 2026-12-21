import type { Metadata } from 'next';
import Link from '@/components/link';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';
import {
  ExVeneravelBioProvider,
  ExVeneravelBioTrigger,
} from '@/modules/public-home/components/ex-veneravel-bio';
import {
  formatPublicDate,
  PublicPageHeader,
  PublicShell,
} from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Gestões · Verdadeira Luz nº 06' };

type PublicGestao = Awaited<ReturnType<typeof loadPublicGestoes>>[number];

/** Cartão de uma Gestão, unificado com a Galeria de Ex-Veneráveis
 * (Luís, 16/12/2026): capa com o Venerável que representa a Gestão,
 * foto inteira sem cortar a cabeça, padrão permanente; sem foto
 * oficial pública, entra o brasão da Loja. Clicando, abre a página
 * própria da Gestão. A vigente ganha o selinho "Vigente". */
function GestaoCard({ gestao, bioSlug = null }: { gestao: PublicGestao; bioSlug?: string | null }) {
  const href = gestao.vigente ? '/inicio/gestao' : `/inicio/gestoes/${gestao.slug}`;
  const luzes = gestao.diretoria.filter(
    (seat) => seat.cargo === 'veneravel_mestre' || seat.cargo.includes('vigilante'),
  );
  return (
    <article
      className="vl6-card vl6-gestao-card"
      style={gestao.vigente ? { borderLeft: '4px solid #c9a24a' } : undefined}
    >
      {bioSlug ? (
        <ExVeneravelBioTrigger
          slug={bioSlug}
          className="vl6-gestao-capa"
          label={`Abrir a biografia de ${gestao.veneravelNome ?? 'Ex-Venerável'}`}
        >
          {gestao.veneravelFotoUrl ? (
            <img
              src={gestao.veneravelFotoUrl}
              alt={`Foto oficial de ${gestao.veneravelNome ?? 'Venerável Mestre'}, Gestão ${gestao.nome}`}
              loading="lazy"
            />
          ) : (
            <span className="vl6-gestao-capa-brasao">
              <img
                src="https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp"
                alt=""
                width={150}
                height={150}
              />
            </span>
          )}
        </ExVeneravelBioTrigger>
      ) : (
        <Link
          href={href}
          className="vl6-gestao-capa"
          aria-label={`Abrir a página da Gestão ${gestao.nome}`}
        >
          {gestao.veneravelFotoUrl ? (
            <img
              src={gestao.veneravelFotoUrl}
              alt={`Foto oficial de ${gestao.veneravelNome ?? 'Venerável Mestre'}, Gestão ${gestao.nome}`}
              loading="lazy"
            />
          ) : (
            <span className="vl6-gestao-capa-brasao">
              <img
                src="https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp"
                alt=""
                width={150}
                height={150}
              />
            </span>
          )}
        </Link>
      )}
      <div className="p-7 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="vl6-h3" style={{ fontSize: 30 }}>
              Gestão {gestao.nome}
            </h3>
            {gestao.vigente && <span className="vl6-selo-vigente">Vigente</span>}
          </div>
          <p className="text-sm text-[#6b6656]">
            {formatPublicDate(gestao.periodoInicio)} a {formatPublicDate(gestao.periodoFim)}
          </p>
        </div>
        {gestao.veneravelNome && (
          <p className="mt-4">
            <span className="vl6-meta block">
              {gestao.vigente ? 'Venerável Mestre' : 'Ex-Venerável Mestre'}
            </span>
            {bioSlug ? (
              <ExVeneravelBioTrigger
                slug={bioSlug}
                className="vl6-h3 vl6-bio-nome-link mt-1"
                label={`Abrir a biografia de ${gestao.veneravelNome}`}
              >
                <span className="vl6-h3 mt-1 block">{gestao.veneravelNome}</span>
              </ExVeneravelBioTrigger>
            ) : (
              <span className="vl6-h3 mt-1 block">{gestao.veneravelNome}</span>
            )}
            {gestao.nota && (
              <span className="mt-1 block text-[13px] text-[#6b6656]">{gestao.nota}</span>
            )}
          </p>
        )}
        {luzes.filter((seat) => seat.cargo !== 'veneravel_mestre').length > 0 && (
          <ul
            className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2"
            style={{ listStyle: 'none', margin: '20px 0 0', padding: 0 }}
          >
            {luzes
              .filter((seat) => seat.cargo !== 'veneravel_mestre')
              .map((seat) => (
                <li key={`${seat.cargo}-${seat.nome}`} className="text-[15px]">
                  <strong className="text-[#13234f]">{seat.cargoLabel}:</strong> {seat.nome}
                </li>
              ))}
          </ul>
        )}
        <Link href={href} className="mt-7 inline-block font-bold text-[#9a7424]">
          {gestao.vigente ? `Conheça a Gestão ${gestao.nome} →` : 'Abrir a página desta Gestão →'}
        </Link>
      </div>
    </article>
  );
}

/**
 * Gestões cadastradas no Portal, remodeladas no padrão do modelo.
 * Funcionalidade preservada: a Gestão vigente vem primeiro, com o
 * selinho "Vigente"; depois o título das Gestões anteriores e cada
 * uma delas, com página própria pelo ano. A Gestão vigente tem
 * página própria em /inicio/gestao.
 */
export default async function PublicGestoesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const busca = (q ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const [todas, bios] = await Promise.all([loadPublicGestoes(), loadPublicBiographies()]);
  // Pop-up da biografia (20/12/2026): a mesma ficha da Galeria de Ex-Veneráveis.
  const bioPorGestao = new Map<string, string>();
  for (const bio of bios) for (const item of bio.gestoes) bioPorGestao.set(item.slug, bio.slug);
  const gestoes = busca
    ? todas.filter((gestao) =>
        [gestao.nome, gestao.veneravelNome ?? '', ...gestao.diretoria.map((seat) => seat.nome)]
          .join(' ')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .includes(busca),
      )
    : todas;
  const vigente = gestoes.find((gestao) => gestao.vigente) ?? null;
  const anteriores = gestoes.filter((gestao) => !gestao.vigente);

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Gestões"
        eyebrow="História da Oficina"
        titulo="Gestões e diretorias"
        resumo="A Loja se mantém pelo trabalho de seus Irmãos. Conheça a diretoria vigente e aqueles que, em cada Gestão, responderam pela condução da Verdadeira Luz nº 06."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          <form method="get" className="mb-10 flex flex-wrap gap-3" role="search">
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Buscar por ano, Venerável ou Vigilante"
              aria-label="Buscar Gestão"
              className="min-w-[260px] flex-1 rounded-full border border-[#d8c9a3] bg-white px-5 py-3 text-[15px]"
            />
            <button type="submit" className="vl6-btn">
              Buscar
            </button>
            {busca && (
              <Link href="/inicio/gestoes" className="vl6-btn vl6-btn-ghost">
                Limpar
              </Link>
            )}
          </form>
          <p className="vl6-lead" style={{ marginBottom: 28 }}>
            {busca
              ? `${gestoes.length} Gestão(ões) encontrada(s), da mais recente para a mais antiga.`
              : `${todas.length} Gestões, da vigente à primeira.`}
          </p>
          {gestoes.length === 0 ? (
            <p className="vl6-lead">
              As Gestões aparecem aqui em breve. Enquanto isso, conheça os{' '}
              <Link href="/inicio/ex-veneraveis" className="font-bold underline">
                ex-Veneráveis
              </Link>
              .
            </p>
          ) : (
            <ExVeneravelBioProvider bios={bios}>
              {vigente && <GestaoCard gestao={vigente} />}
              <h2 className="vl6-h2" style={{ marginTop: vigente ? 56 : 0 }}>
                Gestões anteriores
              </h2>
              <div className="vl6-filete" aria-hidden="true" />
              {anteriores.length > 0 ? (
                <div className="mt-8 flex flex-col gap-6">
                  {anteriores.map((gestao) => (
                    <GestaoCard
                      key={gestao.id}
                      gestao={gestao}
                      bioSlug={bioPorGestao.get(gestao.slug) ?? null}
                    />
                  ))}
                </div>
              ) : (
                <p className="vl6-lead" style={{ marginTop: 24 }}>
                  As Gestões anteriores aparecem aqui em breve.
                </p>
              )}
            </ExVeneravelBioProvider>
          )}
          <div className="mt-14 rounded-2xl p-8 text-center" style={{ background: '#ece6d6' }}>
            <p className="vl6-h3">Primeiro Venerável Mestre: Olinto Pereira de Castro (1947)</p>
            <p className="vl6-lead mx-auto" style={{ marginTop: 12, maxWidth: 680 }}>
              Da primeira Gestão, em 1947, à vigente, a Loja honra os Irmãos que a conduziram.
            </p>
            <div className="vl6-stackM mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/inicio/ex-veneraveis" className="vl6-btn vl6-btn-ghost">
                Galeria de Ex-Veneráveis
              </Link>
              <Link href="/inicio/historia" className="vl6-btn">
                Ler a História →
              </Link>
            </div>
          </div>
          <div className="vl6-stackM mt-12 flex flex-wrap gap-3">
            <Link href="/inicio" className="vl6-btn vl6-btn-ghost">
              Voltar ao início
            </Link>
            <Link href="/login" className="vl6-btn">
              Área do Irmão
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
