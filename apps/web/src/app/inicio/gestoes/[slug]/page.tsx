import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadPublicGestaoDetail } from '@/modules/public-home/lib/load-public-home';
import { GESTAO_LEMA } from '@/modules/public-home/lib/institutional-content';
import {
  PublicComissoes,
  PublicGestaoEventos,
  PublicGestaoMaterias,
  PublicSeatCard,
} from '@/modules/public-home/components/public-gestao';
import {
  formatPublicDate,
  PublicPageHeader,
  PublicShell,
} from '@/modules/public-home/components/public-shell';
import { PublicShare } from '@/modules/public-home/components/public-share';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await loadPublicGestaoDetail(slug);
  return {
    title: detail
      ? `Gestão ${detail.gestao.nome} · Verdadeira Luz nº 06`
      : 'Gestão · Verdadeira Luz nº 06',
  };
}

/**
 * Página própria de cada Gestão pelo ano (Luís, 16/12/2026): memória
 * virtual da Loja. Cargos e comissões só os cadastrados, com logo da
 * Loja e, na vigente, o selo da Gestão; Palavra, Notícias e eventos
 * públicos conforme início e fim do Cadastro de Gestões. O que a
 * Gestão não tiver de informação, a seção simplesmente não aparece.
 */
export default async function PublicGestaoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await loadPublicGestaoDetail(slug);
  if (!detail) notFound();
  const { gestao, noticias, palavras, eventos } = detail;
  const luzes = gestao.diretoria.filter(
    (seat) => seat.cargo === 'veneravel_mestre' || seat.cargo.includes('vigilante'),
  );
  const demais = gestao.diretoria.filter((seat) => !luzes.includes(seat));

  return (
    <PublicShell>
      <PublicPageHeader
        crumb={`Gestões anteriores › Gestão ${gestao.nome}`}
        eyebrow={gestao.vigente ? 'Gestão vigente' : 'Gestão anterior'}
        titulo={`Gestão ${gestao.nome}`}
        resumo={
          gestao.vigente
            ? `${GESTAO_LEMA}. De ${formatPublicDate(gestao.periodoInicio)} a ${formatPublicDate(gestao.periodoFim)}.`
            : `De ${formatPublicDate(gestao.periodoInicio)} a ${formatPublicDate(gestao.periodoFim)}.`
        }
      />

      <section className="vl6-sec" style={{ paddingTop: 56, paddingBottom: 0 }}>
        <div className="vl6-wrap vl6-c2" style={{ alignItems: 'center' }}>
          <div className="text-center">
            {/* Capa da Gestão: o Venerável que a representa, foto
                inteira sem cortar a cabeça, padrão permanente. Sem
                foto oficial pública, entra o brasão/selo da Loja. */}
            {gestao.veneravelFotoUrl ? (
              <img
                src={gestao.veneravelFotoUrl}
                alt={`Foto oficial de ${gestao.veneravelNome ?? 'Venerável Mestre'}, Gestão ${gestao.nome}`}
                className="vl6-gestao-capa-foto"
              />
            ) : (
              <img
                src={
                  gestao.vigente
                    ? 'https://static.wixstatic.com/media/fda302_6d1ff9698e0440dbb7c06407e899c271~mv2.webp'
                    : 'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp'
                }
                alt={
                  gestao.vigente
                    ? 'Selo da Gestão 2026/2027, Fortalecendo Laços, Construindo o Futuro'
                    : 'Brasão da Loja Maçônica Verdadeira Luz nº 06'
                }
                width={440}
                height={447}
                style={{ width: '100%', maxWidth: 320, height: 'auto', margin: '0 auto' }}
              />
            )}
            <img
              src="https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp"
              alt=""
              width={72}
              height={72}
              style={{ width: 72, height: 'auto', margin: '18px auto 0' }}
            />
          </div>
          <div>
            <p className="vl6-eyebrow">
              {gestao.vigente ? 'Venerável Mestre' : 'Ex-Venerável Mestre'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="vl6-h2">{gestao.veneravelNome ?? `Gestão ${gestao.nome}`}</h2>
              {gestao.vigente && <span className="vl6-selo-vigente">Vigente</span>}
            </div>
            {gestao.nota && (
              <p className="mt-2 text-[15px] text-[#6b6656]">{gestao.nota}</p>
            )}
            {gestao.vigente && (
              <p className="vl6-lead" style={{ marginTop: 20 }}>
                A Gestão vigente conduz a Oficina com fraternidade, presença da família e
                compromisso com a comunidade de Rio Verde.
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/inicio/gestoes" className="vl6-btn vl6-btn-ghost">
                Todas as Gestões
              </Link>
              {gestao.vigente && (
                <Link href="/inicio/gestao" className="vl6-btn">
                  Página da Gestão vigente
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {gestao.diretoria.length > 0 && (
        <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 64, marginTop: 72 }}>
          <div className="vl6-wrap">
            <p className="vl6-eyebrow">Administração</p>
            <h2 className="vl6-h2" style={{ marginBottom: 36 }}>
              As Luzes da Loja
            </h2>
            {luzes.length > 0 && (
              <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {luzes.map((seat) => (
                  <PublicSeatCard
                    key={`${seat.cargo}-${seat.nome}`}
                    seat={seat}
                    destaque={seat.cargo === 'veneravel_mestre'}
                  />
                ))}
              </ul>
            )}
            {demais.length > 0 && (
              <>
                <h2 className="vl6-h2" style={{ marginTop: 64, marginBottom: 12 }}>
                  Demais cargos da administração
                </h2>
                <p className="vl6-lead" style={{ marginBottom: 32 }}>
                  Os demais cargos da administração nesta Gestão.
                </p>
                <ul className="vl6-c4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {demais.map((seat) => (
                    <PublicSeatCard key={`${seat.cargo}-${seat.nome}`} seat={seat} />
                  ))}
                </ul>
              </>
            )}
            <PublicComissoes comissoes={gestao.comissoes ?? []} />
          </div>
        </section>
      )}

      <PublicGestaoMaterias titulo="Palavra do Venerável" items={palavras} />
      <PublicGestaoMaterias titulo="Notícias" items={noticias} />
      <PublicGestaoEventos eventos={eventos} />

      <section className="vl6-sec" style={{ paddingTop: 64 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          <PublicShare
            path={`/inicio/gestoes/${gestao.slug}`}
            titulo={`Gestão ${gestao.nome} · Verdadeira Luz nº 06`}
          />
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/inicio/gestoes" className="vl6-btn vl6-btn-ghost">
              Voltar às Gestões
            </Link>
            <Link href="/inicio/ex-veneraveis" className="vl6-btn vl6-btn-ghost">
              Ex-Veneráveis
            </Link>
            <Link href="/inicio" className="vl6-btn">
              Voltar ao início
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
