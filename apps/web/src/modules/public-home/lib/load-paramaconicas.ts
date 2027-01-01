import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import { PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { cargaInicialDasPaginas } from './paramaconicas-carga';
import {
  agendaPorEntidade,
  selecionarParamaconicas,
  type ParamaconicaPublica,
} from './paramaconicas-publicas';
import type { PublicAgendaItem } from './public-home';

// Salvar a ficha na Gestão vence a etiqueta na hora. O prazo é só reserva.
const readParamaconicasShared = unstable_cache(
  async (tenantId: string): Promise<ParamaconicaPublica[]> => {
    const container = createServerContainer();
    const fichas = await container.repositories.paramasonicEntity.listByTenant(tenantId);
    return selecionarParamaconicas(await cargaInicialDasPaginas(container, tenantId, fichas));
  },
  ['public-paramaconicas-v1'],
  { revalidate: 24 * 60 * 60, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.paramaconicas] },
);

// Uma hora, como a agenda do Site: evento que passou sai sozinho.
const readAgendaShared = unstable_cache(
  async (tenantId: string) => {
    const pagina = await createServerContainer().repositories.event.listUpcoming(
      tenantId,
      new Date(),
      { limit: 60 },
    );
    return agendaPorEntidade(pagina.items);
  },
  ['public-paramaconicas-agenda-v1'],
  { revalidate: 60 * 60, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.agenda] },
);

/** Entidades com página publicada. Lança se o banco estiver fora: quem chama decide. */
export const loadParamaconicas = cache(async (): Promise<ParamaconicaPublica[]> => {
  const atual = await getCurrentTenant();
  return atual ? readParamaconicasShared(atual.tenant.id) : [];
});

/** Próximos eventos públicos da entidade. Sem banco, a página sai sem essa parte. */
export async function loadAgendaDaParamaconica(entityId: string): Promise<PublicAgendaItem[]> {
  try {
    const atual = await getCurrentTenant();
    return atual ? ((await readAgendaShared(atual.tenant.id))[entityId] ?? []) : [];
  } catch {
    return [];
  }
}
