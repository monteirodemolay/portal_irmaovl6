import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import {
  PUBLICATION_SHELF_LABELS,
  PUBLICATION_TYPE_LABELS,
  isPublicationOnPublicSite,
  publicationExcerpt,
  renderPublicationText,
  type MemberPublication,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';

/** Só campos públicos: nada de grau, situação interna ou endereço de arquivo. */
export interface PublicPublication {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string | null;
  resumo: string;
  estante: MemberPublication['estante'];
  estanteRotulo: string;
  tipoRotulo: string;
  formato: MemberPublication['formato'];
  autorMemberIds: string[];
  autores: string[];
  dataIso: string | null;
  temCapa: boolean;
  html: string;
  linkExterno: string | null;
  isbnDoi: string | null;
  temArquivo: boolean;
  arquivoNome: string | null;
  etiquetas: string[];
}

async function readPublicPublications(tenantId: string): Promise<PublicPublication[]> {
  const container = createServerContainer();
  const pubs = (await container.repositories.memberPublication.listByTenant(tenantId)).filter(
    isPublicationOnPublicSite,
  );
  const ids = [...new Set(pubs.flatMap((p) => [p.autorMemberId, ...p.coautoresMemberIds]))];
  const membros = await Promise.all(ids.map((id) => container.repositories.member.findById(id).catch(() => null)));
  const nomes = new Map(membros.filter((m) => m && !m.deletedAt).map((m) => [m!.id, m!.nomeCompleto]));
  return pubs
    .map((p) => {
      const memberIds = [p.autorMemberId, ...p.coautoresMemberIds].filter((id) => nomes.has(id));
      return {
        id: p.id,
        slug: p.slug,
        titulo: p.titulo,
        subtitulo: p.subtitulo,
        resumo: publicationExcerpt(p),
        estante: p.estante,
        estanteRotulo: PUBLICATION_SHELF_LABELS[p.estante],
        tipoRotulo: PUBLICATION_TYPE_LABELS[p.tipo],
        formato: p.formato,
        autorMemberIds: memberIds,
        autores: [...memberIds.map((id) => `Ir∴ ${nomes.get(id)}`), ...p.coautoresExternos],
        dataIso: (p.site.decididoEm ?? p.publicadoEm)?.toISOString() ?? null,
        temCapa: Boolean(p.capaUrl),
        html: p.formato === 'texto' ? renderPublicationText(p.texto) : '',
        linkExterno: p.formato === 'link' ? p.linkExterno : null,
        isbnDoi: p.formato === 'link' ? p.isbnDoi : null,
        temArquivo: p.formato === 'pdf' && Boolean(p.arquivoUrl),
        arquivoNome: p.formato === 'pdf' ? p.arquivoNome : null,
        etiquetas: p.etiquetas,
      };
    })
    .sort((a, b) => (b.dataIso ?? '').localeCompare(a.dataIso ?? ''));
}

const readShared = unstable_cache(readPublicPublications, ['public-publicacoes-v1'], {
  revalidate: 3600,
  tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.publicacoes],
});

/** Produções dos Irmãos aprovadas para o site, guardadas por uma hora. */
export const loadPublicPublications = cache(async (): Promise<PublicPublication[]> => {
  try {
    const current = await getCurrentTenant();
    if (!current) return [];
    return await readShared(current.tenant.id);
  } catch {
    return [];
  }
});

export async function loadPublicPublication(slug: string): Promise<PublicPublication | null> {
  return (await loadPublicPublications()).find((p) => p.slug === slug) ?? null;
}
