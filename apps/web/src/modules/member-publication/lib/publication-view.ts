import 'server-only';
import {
  PUBLICATION_SHELF_LABELS,
  PUBLICATION_TYPE_LABELS,
  publicationAudienceLabel,
  publicationExcerpt,
  type MemberPublication,
} from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { PERFIL_IRMAO_PATH, PORTAL_IRMAO_BASE } from '@/lib/membership/portal-paths';

/** Publicações no Portal (rota de construção; no www vira /portal/publicacoes). */
export const PUBLICACOES_PATH = `${PORTAL_IRMAO_BASE}/publicacoes`;
export const MINHAS_PUBLICACOES_PATH = `${PUBLICACOES_PATH}/minhas`;
export const NOVA_PUBLICACAO_PATH = `${PUBLICACOES_PATH}/nova`;
/** Fila e lista da Gestão (área Comunicação). */
export const GESTAO_PUBLICACOES_PATH = '/admin/conteudo/publicacoes-irmaos';
/** Site público (no www sem o prefixo /inicio). */
export const SITE_PUBLICACOES_PATH = '/inicio/publicacoes';

type Container = ReturnType<typeof createServerContainer>;

export interface AutorResumo {
  id: string;
  nome: string;
  fotoUrl: string | null;
  href: string;
}

export interface PublicationCard {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string | null;
  resumo: string;
  estante: MemberPublication['estante'];
  estanteRotulo: string;
  tipo: MemberPublication['tipo'];
  tipoRotulo: string;
  formato: MemberPublication['formato'];
  publico: string;
  visibilidade: MemberPublication['visibilidade'];
  situacao: MemberPublication['situacao'];
  siteStatus: MemberPublication['site']['status'];
  siteMotivo: string | null;
  autores: AutorResumo[];
  coautoresExternos: string[];
  etiquetas: string[];
  dataIso: string | null;
  temCapa: boolean;
  eventId: string | null;
  href: string;
}

/** Nomes e fotos dos autores, lidos uma vez por Irmão. */
export async function carregarAutores(
  container: Container,
  pubs: MemberPublication[],
): Promise<Map<string, AutorResumo>> {
  const ids = new Set<string>();
  for (const p of pubs) {
    ids.add(p.autorMemberId);
    for (const id of p.coautoresMemberIds) ids.add(id);
  }
  const mapa = new Map<string, AutorResumo>();
  await Promise.all(
    [...ids].map(async (id) => {
      const m = await container.repositories.member.findById(id).catch(() => null);
      if (m && !m.deletedAt) {
        mapa.set(id, {
          id,
          nome: m.nomeCompleto,
          fotoUrl: m.fotoUrl ?? null,
          href: `${PERFIL_IRMAO_PATH}/${encodeURIComponent(id)}`,
        });
      }
    }),
  );
  return mapa;
}

export function toPublicationCard(
  p: MemberPublication,
  autores: Map<string, AutorResumo>,
  hrefBase: string = PUBLICACOES_PATH,
): PublicationCard {
  const data = p.publicadoEm ?? p.updatedAt;
  return {
    id: p.id,
    slug: p.slug,
    titulo: p.titulo,
    subtitulo: p.subtitulo,
    resumo: publicationExcerpt(p),
    estante: p.estante,
    estanteRotulo: PUBLICATION_SHELF_LABELS[p.estante],
    tipo: p.tipo,
    tipoRotulo: PUBLICATION_TYPE_LABELS[p.tipo],
    formato: p.formato,
    publico: publicationAudienceLabel(p),
    visibilidade: p.visibilidade,
    situacao: p.situacao,
    siteStatus: p.site.status,
    siteMotivo: p.site.motivo,
    autores: [p.autorMemberId, ...p.coautoresMemberIds]
      .map((id) => autores.get(id))
      .filter((a): a is AutorResumo => Boolean(a)),
    coautoresExternos: p.coautoresExternos,
    etiquetas: p.etiquetas,
    dataIso: data ? new Date(data).toISOString() : null,
    temCapa: Boolean(p.capaUrl),
    eventId: p.eventId,
    href: hrefBase === SITE_PUBLICACOES_PATH ? `${hrefBase}/${p.slug}` : `${hrefBase}/${p.id}`,
  };
}

export function ordenarRecentes<T extends { dataIso: string | null }>(itens: T[]): T[] {
  return [...itens].sort((a, b) => (b.dataIso ?? '').localeCompare(a.dataIso ?? ''));
}

export function dataCurta(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

/** Situação para o autor e para a Gestão, em palavras. */
export function situacaoParaAutor(c: PublicationCard): string {
  if (c.situacao === 'rascunho') return 'Rascunho';
  if (c.situacao === 'encerrado') return 'Encerrado (fora do ar)';
  if (c.visibilidade === 'site' && c.siteStatus === 'aguardando') {
    return 'Publicado para os Irmãos, aguardando o sim para o site';
  }
  if (c.visibilidade === 'site' && c.siteStatus === 'aprovado') return 'Publicado, também no site';
  if (c.siteStatus === 'devolvido') return 'Publicado para os Irmãos; pedido de site devolvido';
  return 'Publicado';
}
