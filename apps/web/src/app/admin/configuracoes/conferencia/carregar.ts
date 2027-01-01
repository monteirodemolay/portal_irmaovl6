import 'server-only';
import type { PageRequest, PageResult } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';
import type { DadosDaConferencia } from './comparar';

async function todasAsPaginas<T>(ler: (page: PageRequest) => Promise<PageResult<T>>): Promise<T[]> {
  const itens: T[] = [];
  let cursor: string | undefined;
  do {
    const pagina = await ler({ cursor, limit: 100 });
    itens.push(...pagina.items);
    cursor = pagina.hasMore ? (pagina.nextCursor ?? undefined) : undefined;
  } while (cursor);
  return itens;
}

/** Lê os dois lados de cada dado. Uma falha de leitura derruba a tela: conferência parcial enganaria. */
export async function carregarDadosDaConferencia(tenantId: string): Promise<DadosDaConferencia> {
  const { repositories: r } = createServerContainer();
  const [irmaos, perfis, relacoes, entidades, albuns, arquivos, livros, itensDaMemoria] =
    await Promise.all([
      todosOsIrmaos(tenantId),
      r.memberCentralProfile.listByTenant(tenantId),
      r.familyRelationship.listByTenant(tenantId),
      r.paramasonicEntity.listByTenant(tenantId),
      r.galleryAlbum.listByTenant(tenantId),
      todasAsPaginas((page) => r.fileAsset.listAll(tenantId, page)),
      r.libraryItem.listByTenant(tenantId),
      todasAsPaginas((page) => r.archiveItem.findByTenant(tenantId, page)),
    ]);

  // `listByIds` lê no máximo 30 pessoas por vez.
  const ids = [
    ...new Set(
      relacoes.flatMap((v) => [
        ...(v.fromKind === 'familyPerson' ? [v.fromId] : []),
        ...(v.toKind === 'familyPerson' ? [v.toId] : []),
      ]),
    ),
  ];
  const lotes = Array.from({ length: Math.ceil(ids.length / 30) }, (_, i) =>
    ids.slice(i * 30, i * 30 + 30),
  );
  const [pessoas, jornadas, integrantes] = await Promise.all([
    Promise.all(lotes.map((lote) => r.familyPerson.listByIds(tenantId, lote))),
    // Só quem informou grau tem o que comparar.
    Promise.all(
      irmaos
        .filter((m) => m.grauFilosofico)
        .map((m) => r.philosophicalJourney.listByMemberId(tenantId, m.id)),
    ),
    Promise.all(
      entidades
        .filter((e) => e.kind === 'female_fraternity' && !e.deletedAt)
        .map((e) => r.paramasonicEntityMember.listByEntity(tenantId, e.id)),
    ),
  ]);

  return {
    irmaos,
    perfis,
    relacoes,
    albuns,
    arquivos,
    livros,
    itensDaMemoria,
    pessoas: pessoas.flat(),
    jornadas: jornadas.flat(),
    integrantesDaFraternidade: integrantes.flat(),
  };
}
