import type { Metadata } from 'next';
import Link from '@/components/link';
import {
  loadPublicGestaoDetail,
  loadPublicGestoes,
  loadPublicHome,
} from '@/modules/public-home/lib/load-public-home';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';
import { ligarFichas } from '@/modules/public-home/lib/public-biography-view';
import { GESTAO_LEMA } from '@/modules/public-home/lib/institutional-content';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import { formatPublicCivilDate } from '@/modules/public-home/lib/public-date';
import { PublicShare } from '@/modules/public-home/components/public-share';
import {
  PublicGestaoAdministracao,
  PublicGestaoEventos,
  PublicGestaoMaterias,
} from '@/modules/public-home/components/public-gestao';

export const metadata: Metadata = { title: 'Gestão atual · Verdadeira Luz nº 06' };

/**
 * A Gestão atual: Luzes, cargos e Comissões com a foto do perfil de cada
 * Irmão e, depois, o que aconteceu no período (Luís, 31/12/2026).
 */
export default async function PublicGestaoPage() {
  const [home, gestoes, bios] = await Promise.all([
    loadPublicHome(),
    loadPublicGestoes(),
    loadPublicBiographies(),
  ]);
  const gestao = gestoes.find((item) => item.vigente) ?? home.gestaoVigente;
  const detail = gestao ? await loadPublicGestaoDetail(gestao.slug) : null;
  const nome = gestao?.nome ?? '';

  return (
    <PublicShell>
      <PublicPageHeader
        crumb={`Gestões › Gestão ${nome}`}
        eyebrow="Gestão atual"
        titulo={`Gestão ${nome}`}
        resumo={`${GESTAO_LEMA}.${
          gestao
            ? ` De ${formatPublicCivilDate(gestao.periodoInicio)} a ${formatPublicCivilDate(gestao.periodoFim)}.`
            : ''
        }`}
      />
      {gestao && (
        <PublicGestaoAdministracao
          gestao={{ ...gestao, diretoria: ligarFichas(gestao.diretoria, bios) }}
        />
      )}
      <PublicGestaoMaterias titulo="Palavra do Venerável" items={detail?.palavras ?? []} />
      <PublicGestaoMaterias titulo="Notícias" items={detail?.noticias ?? []} />
      <PublicGestaoEventos eventos={detail?.eventos ?? []} />
      <section className="vl6-sec" style={{ paddingTop: 48 }}>
        <div className="vl6-wrap">
          <Link href="/inicio/gestoes#galeria-de-honra" className="vl6-btn">
            Ver a Galeria de Honra dos Ex-Veneráveis
          </Link>
          <PublicShare path="/inicio/gestao" titulo={`Gestão ${nome} · Verdadeira Luz nº 06`} />
        </div>
      </section>
    </PublicShell>
  );
}
