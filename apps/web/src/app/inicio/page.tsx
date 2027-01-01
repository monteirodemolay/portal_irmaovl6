import type { Metadata } from 'next';
import Link from '@/components/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { CONTATO, GESTAO_LEMA } from '@/modules/public-home/lib/institutional-content';
import { loadParamaconicas } from '@/modules/public-home/lib/load-paramaconicas';
import {
  formatPublicDate,
  PublicSectionHead,
  PublicShell,
} from '@/modules/public-home/components/public-shell';
import { PublicNewsCard } from '@/modules/public-home/components/public-news-pager';
import { PublicPalavraPopup } from '@/modules/public-home/components/public-palavra-popup';

export const metadata: Metadata = {
  title: 'Verdadeira Luz nº 06 · Loja Maçônica em Rio Verde',
  description:
    'Loja Maçônica Verdadeira Luz nº 06, uma das mais tradicionais Oficinas da Maçonaria Goiana, em Rio Verde, jurisdicionada à Grande Loja Maçônica do Estado de Goiás.',
};

const CONHECA = [
  {
    href: '/inicio/a-maconaria',
    titulo: 'A Maçonaria',
    texto: 'Tradição, valores e construção humana, em linguagem aberta a quem chega.',
  },
  {
    href: '/inicio/historia',
    titulo: 'Nossa História',
    texto: 'Desde 31 de julho de 1947, um legado de Luz em Rio Verde.',
  },
  {
    href: '/inicio/linha-do-tempo',
    titulo: 'Linha do Tempo',
    texto: 'Os marcos da Oficina, da fundação ao Templo Ivan Damasceno.',
  },
  {
    href: '/inicio/gestoes#galeria-de-honra',
    titulo: 'Ex-Veneráveis',
    texto: 'Os Veneráveis Mestres que conduziram a Oficina ao longo das Gestões.',
  },
] as const;

/**
 * Início público no modelo do Claude, adaptado aos dados existentes:
 * fachada do Templo esmaecida na entrada, sem texto sobre a foto, com
 * o texto institucional abaixo; depois números, 3 notícias, Palavra,
 * Conheça, paramaçônicas, letreiro do Instagram com fotos públicas já
 * existentes, agenda só de eventos públicos, galeria aprovada e fecho
 * da Gestão. Sem reuniões, sessões nem pauta fechada na entrada, e
 * sem feed automático do Instagram. A foto da fachada mora no Wix
 * Media (Institucional / Templo Ivan Damasceno), conforme o doc 27:
 * nada de Blob nem binário novo no repositório.
 */
export default async function PublicHomePage() {
  const [data, paramaconicas] = await Promise.all([
    loadPublicHome(),
    loadParamaconicas().catch(() => []),
  ]);
  const palavra = data.palavras[0] ?? null;
  const veneravel = data.gestaoVigente?.diretoria.find((seat) => seat.cargo === 'veneravel_mestre');
  const vigilantes = (data.gestaoVigente?.diretoria ?? []).filter((seat) =>
    seat.cargo.includes('vigilante'),
  );
  const fotosLetreiro = Array.from(
    new Set([
      ...data.galeria.map((foto) => foto.src),
      ...data.noticias.map((item) => item.imagemCapaUrl).filter(Boolean),
      '/inicio/hero-templo.webp',
      '/inicio/banner-palavra-do-veneravel.webp',
    ]),
  ).slice(0, 8) as string[];
  const anos = new Date().getFullYear() - 1947;

  return (
    <PublicShell>
      <div className="vl6-capa-inicio">
        <section className="vl6-entrada">
          <img
            src="https://static.wixstatic.com/media/fda302_968f8b3fc3df4e6d90f084a86bb4b972~mv2.jpg/v1/fill/w_1152,h_2048,al_c,q_85/fachada-templo.jpg"
            alt="Fachada do Templo Ivan Damasceno, da Loja Maçônica Verdadeira Luz nº 06, em Rio Verde"
            width={1152}
            height={2048}
            fetchPriority="high"
          />
        </section>

        <section className="vl6-sec vl6-capa-texto" style={{ paddingTop: 44, paddingBottom: 56 }}>
          <div className="vl6-wrap" style={{ maxWidth: 980 }}>
            <p className="vl6-eyebrow vl6-rise">Desde 31 de julho de 1947</p>
            <h1 className="vl6-h1 vl6-rise vl6-d1">
              Construindo homens melhores para uma sociedade melhor.
            </h1>
            <div className="vl6-filete" aria-hidden="true" />
            <p className="vl6-lead vl6-rise vl6-d2" style={{ marginTop: 24, maxWidth: 720 }}>
              Loja Maçônica Verdadeira Luz nº 06, uma das mais tradicionais Oficinas da Maçonaria
              Goiana, em Rio Verde. Jurisdicionada à Grande Loja Maçônica do Estado de Goiás.
            </p>
            <div className="vl6-stackM vl6-rise vl6-d3 mt-9 flex flex-wrap gap-3">
              <Link href="/inicio/historia" className="vl6-btn">
                Conheça a nossa história
              </Link>
              <Link href="/inicio/contato" className="vl6-btn vl6-btn-ghost">
                Fale com a Loja
              </Link>
            </div>
          </div>
        </section>
      </div>

      <section className="vl6-numeros" aria-label="A Loja em números">
        <div className="vl6-wrap vl6-numeros-in" style={{ paddingInline: 0 }}>
          <div className="vl6-cell">
            <b>1947</b>
            <span>Ano de fundação</span>
          </div>
          <div className="vl6-cell">
            <b>{anos} anos</b>
            <span>De história em Rio Verde</span>
          </div>
          <div className="vl6-cell">
            <b>2026/2027</b>
            <span>Gestão vigente da Oficina</span>
          </div>
          <div className="vl6-cell">
            <b>Centro</b>
            <span>Rua Raul Seabra, 71</span>
          </div>
        </div>
      </section>

      <section className="vl6-sec">
        <div className="vl6-wrap">
          <PublicSectionHead
            eyebrow="Notícias"
            titulo="Acontece na Verdadeira Luz"
            href="/inicio/noticias"
            hrefLabel="Todas as notícias"
          />
          {data.noticias.length > 0 ? (
            <ul className="vl6-c3 vl6-rail" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {data.noticias.slice(0, 3).map((item) => (
                <li key={item.slug} className="min-w-0">
                  <PublicNewsCard item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="vl6-lead">
              As notícias voltam a aparecer aqui em instantes.{' '}
              <Link href="/inicio/noticias" className="font-bold underline">
                Ver todas as notícias
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="vl6-azul vl6-sec">
        <div className="vl6-wrap vl6-c2" style={{ alignItems: 'center' }}>
          <img
            // Imagem fixa da Palavra do Venerável (Luís, 21/12/2026): não troca
            // pela capa de cada Palavra.
            src="/inicio/banner-palavra-do-veneravel.webp"
            alt="Palavra do Venerável"
            width={1000}
            height={580}
            loading="lazy"
            className="w-full rounded-2xl object-contain"
            style={{ minHeight: 300, background: '#0e1a3c' }}
          />
          <div>
            <p className="vl6-eyebrow">Palavra do Venerável · Toda semana</p>
            <blockquote className="vl6-citacao" style={{ margin: '22px 0 0' }}>
              {palavra?.titulo ??
                'Reflexão, orientação e fraternidade para o fortalecimento da nossa Oficina.'}
            </blockquote>
            {palavra?.subtitulo && (
              <p className="mt-4 text-[17px] italic leading-relaxed text-[#e8e2d2]">
                {palavra.subtitulo}
              </p>
            )}
            <p className="mt-6 text-[15px] text-[#e8e2d2]">
              {veneravel?.nome ?? 'Dino Moraes de Sousa'} · Venerável Mestre
              {palavra ? ` · ${formatPublicDate(palavra.dataPublicacao)}` : ''}
            </p>
            <div className="vl6-stackM mt-8 flex flex-wrap gap-3">
              {palavra ? (
                <PublicPalavraPopup
                  titulo={palavra.titulo}
                  conteudoHtml={data.palavraAtualHtml}
                  excerpt={palavra.excerpt}
                  href={palavra.href}
                  veneravelNome={veneravel?.nome ?? 'Dino Moraes de Sousa'}
                  gestaoNome={data.gestaoVigente?.nome ?? null}
                  fotoUrl={veneravel?.fotoUrl ?? palavra.imagemCapaUrl}
                  dataLabel={formatPublicDate(palavra.dataPublicacao)}
                />
              ) : (
                <Link href="/inicio/palavra-do-veneravel" className="vl6-btn vl6-btn-gold">
                  Abrir a Palavra
                </Link>
              )}
              <Link
                href="/inicio/palavra-do-veneravel"
                className="vl6-btn"
                style={{ background: 'transparent', borderColor: '#e3c57a', color: '#e3c57a' }}
              >
                Consultar o arquivo
              </Link>
              {palavra?.videoUrl && (
                <a
                  href={palavra.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="vl6-btn"
                  style={{ background: 'transparent', borderColor: '#e3c57a', color: '#e3c57a' }}
                >
                  Ver o vídeo
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="vl6-sec">
        <div className="vl6-wrap">
          <PublicSectionHead eyebrow="Conheça" titulo="A Loja e a Maçonaria" />
          <ul className="vl6-c4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {CONHECA.map((item) => (
              <li key={item.href} className="min-w-0">
                <Link href={item.href} className="vl6-card vl6-lift block h-full p-7">
                  <span className="vl6-h3 block">{item.titulo}</span>
                  <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
                    {item.texto}
                  </span>
                  <span className="mt-5 block font-bold text-[#9a7424]">Ler →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {paramaconicas.length > 0 && (
        <section className="vl6-sec" style={{ background: '#ece6d6', paddingBlock: 64 }}>
          <div className="vl6-wrap">
            <PublicSectionHead
              eyebrow="Família Verdadeira Luz"
              titulo="Entidades paramaçônicas"
              href="/inicio/paramaconicas"
              hrefLabel="Conheça as entidades"
            />
            <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {paramaconicas.map((entidade) => (
                <li key={entidade.slug} className="min-w-0">
                  <Link
                    href={`/inicio/paramaconicas/${entidade.slug}`}
                    className="vl6-card vl6-lift block h-full p-7"
                  >
                    {entidade.brasaoUrl && (
                      <img
                        src={entidade.brasaoUrl}
                        alt=""
                        loading="lazy"
                        className="mb-5 h-20 w-20 object-contain"
                      />
                    )}
                    <span className="vl6-h3 block">{entidade.nome}</span>
                    <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
                      {entidade.chamada}
                    </span>
                    {entidade.instagramHandle && (
                      <span className="vl6-meta mt-5 block">{entidade.instagramHandle}</span>
                    )}
                    <span className="mt-3 block font-bold text-[#9a7424]">Conhecer →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="vl6-sec" style={{ paddingBottom: 64 }}>
        <div className="vl6-wrap">
          <PublicSectionHead
            eyebrow="Instagram"
            titulo="Acompanhe a @lojavl6"
            href={CONTATO.instagram}
            hrefLabel="Seguir"
          />
        </div>
        <a
          href={CONTATO.instagram}
          target="_blank"
          rel="noreferrer"
          aria-label="Instagram da Loja, @lojavl6"
          className="vl6-marquee block"
        >
          <span className="vl6-marquee-track">
            {[...fotosLetreiro, ...fotosLetreiro].map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt=""
                loading="lazy"
                width={230}
                height={230}
              />
            ))}
          </span>
        </a>
      </section>

      {data.agenda.length > 0 && (
        <section className="vl6-sec" style={{ paddingTop: 0 }}>
          <div className="vl6-wrap">
            <PublicSectionHead eyebrow="Agenda pública" titulo="Próximos eventos abertos" />
            <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {data.agenda.map((evento) => (
                <li key={`${evento.titulo}-${evento.dataInicio}`} className="vl6-card p-7">
                  <p className="vl6-meta">{formatPublicDate(evento.dataInicio)}</p>
                  <p className="vl6-h3 mt-2.5">{evento.titulo}</p>
                  {evento.local && (
                    <p className="mt-2 text-[15px] text-[#4a4c5c]">{evento.local}</p>
                  )}
                  {evento.descricaoCurta && (
                    <p className="mt-2 text-[15px] leading-relaxed text-[#4a4c5c]">
                      {evento.descricaoCurta}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {data.galeria.length > 0 && (
        <section className="vl6-sec" style={{ paddingTop: 0 }}>
          <div className="vl6-wrap">
            <PublicSectionHead eyebrow="Galeria" titulo="Registros da Oficina" />
            <ul className="vl6-c4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {data.galeria.slice(0, 8).map((foto) => (
                <li key={foto.id}>
                  <img
                    src={foto.src}
                    alt={foto.altText}
                    loading="lazy"
                    className="aspect-square w-full rounded-2xl object-cover"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="vl6-sec" style={{ background: '#ece6d6' }}>
        <div className="vl6-wrap">
          <div>
            <p className="vl6-eyebrow">Gestão 2026/2027</p>
            <h2 className="vl6-h2">“{GESTAO_LEMA}”</h2>
            <p className="vl6-lead" style={{ marginTop: 20, maxWidth: 560 }}>
              {veneravel
                ? `Sob a condução do Venerável Mestre ${veneravel.nome}${
                    vigilantes.length
                      ? `, com ${vigilantes
                          .map((seat) => `${seat.nome}, ${seat.cargoLabel}`)
                          .join(' e ')}`
                      : ''
                  }, a Gestão 2026/2027 fortalece os laços entre os Irmãos e suas famílias.`
                : 'A Gestão 2026/2027 fortalece os laços entre os Irmãos e suas famílias, construindo o futuro da Oficina.'}
            </p>
            <Link href="/inicio/gestao" className="vl6-btn" style={{ marginTop: 28 }}>
              Conheça a Gestão →
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
