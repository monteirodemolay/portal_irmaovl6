import 'server-only';
import { loadPublicPublications } from '@/modules/member-publication/lib/load-public-publications';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import { normalizeBiographyName, type PublicBiography } from '@vl6/domain';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';
import { perfilParaBiografia } from './curriculo-da-biografia';
import { loadMateriasDasBiografias, loadPublicGestoes } from './load-public-home';
import {
  buildPublicBiographyViews,
  mostraPublicacoes,
  slugDaFonte,
  type PublicBiographySource,
  type PublicBiographyView,
} from './public-biography-view';

const BIOGRAFIAS_REVALIDATE_SECONDS = 60 * 60 * 6;

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/**
 * Lê as biografias salvas e, de quem partiu, o cadastro de cada
 * Ex-Venerável, para a trajetória ficar aberta mesmo sem biografia escrita
 * (Luís, 31/12/2026). Poucas leituras por Irmão, em cache até alguém salvar
 * uma biografia ou um cadastro (cota do banco).
 */
async function readPublicBiographySources(
  tenantId: string,
  exVeneraveis: string[],
): Promise<PublicBiographySource[]> {
  const container = createServerContainer();
  const [bios, falecidos] = await Promise.all([
    container.repositories.publicBiography.listByTenant(tenantId),
    safe(
      container.repositories.member
        .search({ tenantId, situacao: 'falecido' }, { limit: 500 })
        .then((page) => page.items),
      [],
    ),
  ]);
  const comBiografia = new Set(bios.map((bio) => bio.memberId));
  const nomes = falecidos.map((member) => normalizeBiographyName(member.nomeCompleto));
  // Só nome completo igual e único: homônimo nunca recebe a trajetória do outro.
  const semBiografia = falecidos.filter((member, i) => {
    const nome = nomes[i]!;
    return (
      !comBiografia.has(member.id) &&
      exVeneraveis.includes(nome) &&
      nomes.indexOf(nome) === nomes.lastIndexOf(nome)
    );
  });
  const alvos: Array<{ biography: PublicBiography | null; memberId: string }> = [
    ...bios.map((biography) => ({ biography, memberId: biography.memberId })),
    ...semBiografia.map((member) => ({ biography: null, memberId: member.id })),
  ];
  const sources = await Promise.all(
    alvos.map(async ({ biography, memberId }): Promise<PublicBiographySource | null> => {
      const member =
        falecidos.find((item) => item.id === memberId) ??
        (await safe(container.repositories.member.findById(memberId), null));
      if (!member || member.deletedAt || member.contaTeste) return null;
      // Rascunho de Irmão vivo: nada do perfil é lido, nada vai ao Site.
      const abre = biography?.situacaoPublicacao === 'publicado' || member.situacao === 'falecido';
      const [titulos, honrarias, jornada, central] = abre
        ? await Promise.all([
            safe(container.repositories.memberTitle.listByMemberId(tenantId, member.id), []),
            safe(container.repositories.honor.listByMemberId(tenantId, member.id), []),
            safe(
              container.repositories.philosophicalJourney.listByMemberId(tenantId, member.id),
              [],
            ),
            safe(
              container.repositories.memberCentralProfile.findByMemberId(tenantId, member.id),
              null,
            ),
          ])
        : [[], [], [], null];
      return {
        biography,
        member: {
          id: member.id,
          nomeCompleto: member.nomeCompleto,
          fotoUrl: member.fotoUrl,
          situacao: member.situacao,
          dataNascimento: member.dataNascimento,
          dataFalecimento: member.dataFalecimento,
          dataIniciacao: member.dataIniciacao,
          dataElevacao: member.dataElevacao,
          dataExaltacao: member.dataExaltacao,
          lojaIniciacao: member.lojaIniciacao ?? null,
          profissao: member.profissao,
          conjugeNome: member.conjugeNome,
          filhos: (member.filhos ?? []).map((filho) => ({ nome: filho.nome })),
        },
        ...perfilParaBiografia(member, titulos, honrarias, jornada, central),
      };
    }),
  );
  return sources.filter((source): source is PublicBiographySource => source !== null);
}

const readPublicBiographySourcesShared = unstable_cache(
  readPublicBiographySources,
  ['public-biographies-v2'],
  {
    revalidate: BIOGRAFIAS_REVALIDATE_SECONDS,
    tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.biografias],
  },
);

/** Uma ficha por Venerável, o atual inclusive, com o que cada um autorizou. */
export const loadPublicBiographies = cache(async (): Promise<PublicBiographyView[]> => {
  const gestoes = await loadPublicGestoes();
  const current = await safe(getCurrentTenant(), null);
  const nomes = [
    ...new Set(gestoes.flatMap((g) => g.veneravelNome ?? []).map(normalizeBiographyName)),
  ].sort();
  const [sources, materias] = current
    ? await Promise.all([
        safe(readPublicBiographySourcesShared(current.tenant.id, nomes), []),
        loadMateriasDasBiografias(current.tenant.id),
      ])
    : [[], []];
  const views = buildPublicBiographyViews(gestoes, sources, materias);
  // Publicações aprovadas para o site, ligadas pela ficha da biografia.
  const memberPorSlug = new Map(
    sources.filter(mostraPublicacoes).map((s) => [slugDaFonte(s), s.member.id]),
  );
  const publicacoes = memberPorSlug.size ? await safe(loadPublicPublications(), []) : [];
  if (publicacoes.length === 0) return views;
  return views.map((view) => {
    const memberId = memberPorSlug.get(view.slug);
    if (!memberId) return view;
    const dele = publicacoes
      .filter((p) => p.autorMemberIds.includes(memberId))
      .map((p) => ({
        slug: p.slug,
        titulo: p.titulo,
        rotulo: `${p.estanteRotulo} · ${p.tipoRotulo}`,
      }));
    return dele.length ? { ...view, publicacoes: dele } : view;
  });
});

export async function loadPublicBiography(slug: string): Promise<PublicBiographyView | null> {
  return (await loadPublicBiographies()).find((view) => view.slug === slug) ?? null;
}

/** Quem tem página de Venerável, em ordem alfabética, para ligar uma notícia. */
export async function loadIrmaosComPagina(): Promise<Array<{ slug: string; nome: string }>> {
  const views = await safe(loadPublicBiographies(), []);
  return views
    .map(({ slug, nome }) => ({ slug, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
