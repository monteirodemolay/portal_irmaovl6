import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { formatPublicDate, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = {
  title: 'Portal VL6 · Loja Maçônica Verdadeira Luz nº 6',
  description:
    'Página pública da Loja Maçônica Verdadeira Luz nº 6, de Rio Verde/GO: notícias, Palavra do Venerável, agenda pública e Gestões.',
};

// Arquivos reais da tela inicial atual do vl6.com.br. O Wix segue como
// reserva/banco de arquivos até o corte aprovado; notícias e Palavra vêm
// do banco do Portal, com cache e limites enxutos em loadPublicHome.
const HERO_BANNER_URL =
  'https://static.wixstatic.com/media/fda302_2d21ab8872d645638a4c47a29b3fec80~mv2.png/v1/fill/w_980,h_538,al_c,q_90,usm_0.66_1.00_0.01,enc_avif,quality_auto/fda302_2d21ab8872d645638a4c47a29b3fec80~mv2.png';
const PALAVRA_BANNER_URL =
  'https://static.wixstatic.com/media/fda302_2efcac2905b44e8f919d2f49e13cb579~mv2.jpg/v1/fill/w_628,h_353,fp_0.50_0.50,q_90,enc_avif,quality_auto/fda302_2efcac2905b44e8f919d2f49e13cb579~mv2.webp';

const NOTICIAS_POR_PAGINA = 2;

function tempoRelativo(iso: string | null): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return formatPublicDate(iso);
  const minutos = Math.floor(diffMs / 60000);
  if (minutos < 60) return minutos <= 1 ? 'há 1 minuto' : `há ${minutos} minutos`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return horas === 1 ? 'há 1 hora' : `há ${horas} horas`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
  return formatPublicDate(iso);
}

function PaginaLink({
  pagina,
  atual,
  children,
  label,
}: {
  pagina: number;
  atual: number;
  children: string;
  label: string;
}) {
  const className =
    'flex h-11 min-w-11 items-center justify-center px-2 text-xl text-neutral-500 transition hover:text-neutral-900';
  if (pagina === atual) {
    return (
      <span aria-hidden="true" className={`${className} opacity-35`}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={pagina <= 1 ? '/inicio#acontece' : `/inicio?pagina=${pagina}#acontece`}
      aria-label={label}
      className={className}
    >
      {children}
    </Link>
  );
}

/**
 * Página inicial pública servida pelo Portal, refeita para ficar parecida
 * com a tela inicial atual do www.vl6.com.br a partir dos prints de Luís:
 * banner da Loja com curva dourada e selo da Gestão, faixa da jurisdição,
 * "Acontece na Verdadeira Luz" paginado, banner da Palavra, Instagram e
 * rodapé da casca pública. Dados do banco privado, só campos públicos.
 */
export default async function PublicHomePage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const [{ pagina: paginaParam }, data] = await Promise.all([searchParams, loadPublicHome()]);
  const gestao = data.gestaoVigente;
  const palavra = data.palavras[0] ?? null;
  const totalPaginas = Math.max(1, Math.ceil(data.noticias.length / NOTICIAS_POR_PAGINA));
  const paginaSolicitada = Number.parseInt(paginaParam ?? '1', 10);
  const pagina = Number.isFinite(paginaSolicitada)
    ? Math.min(Math.max(paginaSolicitada, 1), totalPaginas)
    : 1;
  const noticiasDaPagina = data.noticias.slice(
    (pagina - 1) * NOTICIAS_POR_PAGINA,
    pagina * NOTICIAS_POR_PAGINA,
  );

  return (
    <PublicShell
      tenantNome={data.tenantNome}
      brasaoUrl={data.brasaoUrl}
      gestaoNome={gestao?.nome ?? '2026/2027'}
      variant="home"
    >
      <section aria-label={data.tenantNome} className="relative w-full overflow-hidden bg-[#07182e]">
        <img
          src={data.heroPhotoUrl ?? HERO_BANNER_URL}
          alt="Fachada azul da Loja Maçônica Verdadeira Luz nº 6"
          className="h-[21rem] w-full object-cover object-center sm:h-[28rem] lg:h-[34rem]"
        />
        {/* Curva dourada sobre o banner, como na tela atual. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[42%] top-0 h-full w-[68%] rounded-r-[100%] border-r-4 border-[#c9a24d] bg-[#07182e]/35 sm:-left-[34%] sm:w-[56%]"
        />
        <img
          src="/branding/gestao-2026-2027.png"
          alt="Gestão 2026/2027 — Fortalecendo Laços, Construindo o Futuro"
          className="absolute bottom-8 left-3 w-24 drop-shadow-xl sm:bottom-12 sm:left-8 sm:w-36 lg:w-44"
        />
        <h1 className="sr-only">{data.tenantNome}</h1>
      </section>

      <section className="bg-[#f7f3ea] px-5 py-6 text-center sm:py-8">
        <p className="mx-auto max-w-3xl text-sm font-medium uppercase leading-relaxed tracking-[0.3em] text-neutral-800 sm:text-xl">
          Jurisdicionada à Grande Loja Maçônica do Estado de Goiás
        </p>
      </section>

      <section id="acontece" className="scroll-mt-20 bg-[#fbf8f1] px-5 py-8 sm:py-10">
        <h2 className="mx-auto w-fit max-w-full text-center text-xl font-bold uppercase tracking-[0.14em] text-neutral-900 underline decoration-1 underline-offset-4 sm:text-3xl">
          Acontece na Verdadeira Luz
        </h2>

        {noticiasDaPagina.length > 0 ? (
          <div className="mx-auto mt-7 flex w-full max-w-3xl flex-col gap-6">
            {noticiasDaPagina.map((noticia) => (
              <Link
                key={noticia.slug}
                href={noticia.href}
                className="group flex min-w-0 items-start gap-4"
              >
                {noticia.imagemCapaUrl ? (
                  <img
                    src={noticia.imagemCapaUrl}
                    alt=""
                    className="h-28 w-28 shrink-0 object-cover sm:h-36 sm:w-36"
                  />
                ) : (
                  <span className="flex h-28 w-28 shrink-0 items-center justify-center bg-[#07182e] p-3 sm:h-36 sm:w-36">
                    <img src="/branding/logo-light.png" alt="" className="max-h-full object-contain" />
                  </span>
                )}
                <span className="min-w-0 pt-1">
                  <span className="block break-words text-lg font-bold leading-snug text-neutral-900 group-hover:underline sm:text-2xl">
                    {noticia.titulo}
                  </span>
                  <span className="mt-2 block text-sm text-neutral-500">
                    {tempoRelativo(noticia.dataPublicacao)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mx-auto mt-7 max-w-2xl text-center text-sm leading-6 text-neutral-600">
            As notícias publicadas no Portal aparecem aqui. Enquanto isso, o arquivo completo
            continua no{' '}
            <a
              href="https://www.vl6.com.br/blog/categories/notícias"
              className="font-bold underline"
            >
              site atual
            </a>
            .
          </p>
        )}

        <nav
          aria-label="Paginação das notícias"
          className="mx-auto mt-6 flex max-w-3xl items-center justify-center gap-1 text-neutral-600"
        >
          <PaginaLink pagina={1} atual={pagina} label="Primeira página de notícias">
            {'<<'}
          </PaginaLink>
          <PaginaLink pagina={Math.max(1, pagina - 1)} atual={pagina} label="Notícias anteriores">
            {'<'}
          </PaginaLink>
          <span className="px-3 text-base" aria-current="page">
            {pagina}/{totalPaginas}
          </span>
          <PaginaLink
            pagina={Math.min(totalPaginas, pagina + 1)}
            atual={pagina}
            label="Próximas notícias"
          >
            {'>'}
          </PaginaLink>
          <PaginaLink pagina={totalPaginas} atual={pagina} label="Última página de notícias">
            {'>>'}
          </PaginaLink>
        </nav>
      </section>

      <section className="bg-[#fbf8f1] px-4 pb-10 sm:px-6">
        <Link
          href={palavra?.href ?? '/inicio/palavra-do-veneravel'}
          aria-label={palavra ? `Ler ${palavra.titulo}` : 'Palavra do Venerável'}
          className="group mx-auto block w-full max-w-4xl overflow-hidden shadow-md"
        >
          <img
            src={palavra?.imagemCapaUrl ?? PALAVRA_BANNER_URL}
            alt="Palavra do Venerável"
            className="aspect-[16/9] w-full object-cover transition duration-300 group-hover:scale-[1.01]"
          />
        </Link>
        <div className="mx-auto mt-3 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-bold">
          <Link href={palavra?.href ?? '/inicio/palavra-do-veneravel'} className="underline-offset-4 hover:underline">
            Ler a palavra
          </Link>
          <Link href="/inicio/palavra-do-veneravel" className="underline-offset-4 hover:underline">
            Palavras anteriores
          </Link>
        </div>
      </section>

      <section className="bg-[#061a33] px-5 py-10 text-center text-white sm:py-12">
        <h2 className="text-2xl font-bold uppercase tracking-[0.38em] sm:text-3xl">Instagram</h2>
        <a
          href="https://www.instagram.com/lojavl6/"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block text-base font-semibold text-white/85 underline-offset-4 hover:underline"
        >
          @lojavl6
        </a>
        {data.galeria.length > 0 && (
          <div className="mx-auto mt-7 grid w-full max-w-4xl grid-cols-2 gap-2 sm:grid-cols-3">
            {data.galeria.slice(0, 6).map((foto) => (
              <figure key={foto.id} className="min-w-0 overflow-hidden">
                <img src={foto.src} alt={foto.altText} className="aspect-square w-full object-cover" />
              </figure>
            ))}
          </div>
        )}
      </section>

      {data.agenda.length > 0 && (
        <section className="bg-[#fbf8f1] px-5 py-9">
          <h2 className="text-center text-xl font-bold uppercase tracking-[0.14em] text-neutral-900 underline decoration-1 underline-offset-4 sm:text-2xl">
            Agenda pública
          </h2>
          <div className="mx-auto mt-6 grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
            {data.agenda.map((evento) => (
              <article
                key={`${evento.titulo}-${evento.dataInicio}`}
                className="min-w-0 border border-neutral-200 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#9a741f]">
                  {formatPublicDate(evento.dataInicio)}
                </p>
                <h3 className="mt-1 break-words text-lg font-bold leading-snug">{evento.titulo}</h3>
                <p className="mt-1 break-words text-sm text-neutral-600">{evento.local}</p>
                {evento.descricaoCurta && (
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{evento.descricaoCurta}</p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </PublicShell>
  );
}
