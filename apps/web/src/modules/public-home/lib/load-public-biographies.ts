import 'server-only';
import { loadPublicPublications } from '@/modules/member-publication/lib/load-public-publications';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import { HONOR_TYPE_LABELS, MEMBER_TITLE_LABELS, type HonorTypeKey } from '@vl6/shared';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';
import { loadPublicGestoes } from './load-public-home';
import {
  buildPublicBiographyViews,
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
 * Lê só as biografias publicadas e, para cada uma, o cadastro, os títulos,
 * as honrarias e a formação do Irmão: poucas leituras por Irmão, em cache
 * até alguém salvar uma biografia (cota do banco).
 */
async function readPublicBiographySources(tenantId: string): Promise<PublicBiographySource[]> {
  const container = createServerContainer();
  const bios = (await container.repositories.publicBiography.listByTenant(tenantId)).filter(
    (bio) => bio.situacaoPublicacao === 'publicado',
  );
  const sources = await Promise.all(
    bios.map(async (biography): Promise<PublicBiographySource | null> => {
      const member = await safe(container.repositories.member.findById(biography.memberId), null);
      if (!member || member.deletedAt || member.contaTeste) return null;
      const [titulos, honrarias, central] = await Promise.all([
        biography.mostrar.maconica
          ? safe(container.repositories.memberTitle.listByMemberId(tenantId, member.id), [])
          : Promise.resolve([]),
        biography.mostrar.maconica
          ? safe(container.repositories.honor.listByMemberId(tenantId, member.id), [])
          : Promise.resolve([]),
        biography.mostrar.vida
          ? safe(
              container.repositories.memberCentralProfile.findByMemberId(tenantId, member.id),
              null,
            )
          : Promise.resolve(null),
      ]);
      return {
        biography,
        member: {
          nomeCompleto: member.nomeCompleto,
          fotoUrl: member.fotoUrl,
          situacao: member.situacao,
          dataNascimento: member.dataNascimento,
          dataFalecimento: member.dataFalecimento,
          dataIniciacao: member.dataIniciacao,
          profissao: member.profissao,
          conjugeNome: member.conjugeNome,
          filhos: (member.filhos ?? []).map((filho) => ({ nome: filho.nome })),
        },
        titulos: [
          ...new Set(
            titulos
              .filter((titulo) => !titulo.deletedAt)
              .map((titulo) =>
                titulo.titulo === 'outro'
                  ? (titulo.tituloOutro ?? '').trim()
                  : MEMBER_TITLE_LABELS[titulo.titulo],
              )
              .filter(Boolean),
          ),
        ],
        honrarias: honrarias
          .filter((honra) => !honra.deletedAt)
          .map((honra) => {
            const ano = honra.data ? ` (${new Date(honra.data).getUTCFullYear()})` : '';
            const tipo = HONOR_TYPE_LABELS[honra.tipo as HonorTypeKey] ?? '';
            const nome = honra.nomeOficial?.trim() || tipo;
            return `${nome}, ${honra.instituicaoConcedente}${ano}`;
          }),
        formacao: central?.formacao?.trim() || null,
      };
    }),
  );
  return sources.filter((source): source is PublicBiographySource => source !== null);
}

const readPublicBiographySourcesShared = unstable_cache(
  readPublicBiographySources,
  ['public-biographies-v1'],
  {
    revalidate: BIOGRAFIAS_REVALIDATE_SECONDS,
    tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.biografias],
  },
);

/** Uma ficha por Ex-Venerável, com a biografia publicada quando houver. */
export const loadPublicBiographies = cache(async (): Promise<PublicBiographyView[]> => {
  const gestoes = await loadPublicGestoes();
  const current = await safe(getCurrentTenant(), null);
  const sources = current
    ? await safe(readPublicBiographySourcesShared(current.tenant.id), [])
    : [];
  const views = buildPublicBiographyViews(gestoes, sources);
  // Publicações aprovadas para o site, ligadas pela ficha da biografia.
  const memberPorSlug = new Map(sources.map((s) => [s.biography.slug, s.biography.memberId]));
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
