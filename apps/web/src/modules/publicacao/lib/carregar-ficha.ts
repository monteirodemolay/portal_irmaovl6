import 'server-only';
import { notFound } from 'next/navigation';
import { dentroDoPeriodo, hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { carregarConteudoDoAcontecimento } from './publicar-acontecimento';

/** O acontecimento e tudo o que é dele: base da ficha e da tela "Mais". */
export async function carregarFicha(eventId: string) {
  const session = await requirePagePermission('event:read');
  const ctx = session.authContext;
  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== ctx.tenantId || event.deletedAt) notFound();

  const pode = (permissao: Parameters<typeof hasPermission>[1]) => hasPermission(ctx, permissao);
  const erros: string[] = [];
  /** Uma parte que falha não derruba a ficha: vira aviso no topo. */
  async function carregar<T>(nome: string, ler: () => Promise<T>, vazio: T): Promise<T> {
    try {
      return await ler();
    } catch {
      erros.push(nome);
      return vazio;
    }
  }

  const [conteudo, gestoes, entidades] = await Promise.all([
    carregar(
      'Textos e arquivos',
      () => carregarConteudoDoAcontecimento(container, ctx.tenantId, eventId),
      { noticias: [], avisos: [], acervo: [] },
    ),
    carregar('Gestões', () => container.repositories.boardTerm.listByTenant(ctx.tenantId), []),
    carregar(
      'Entidades paramaçônicas',
      () => container.repositories.paramasonicEntity.listByTenant(ctx.tenantId),
      [],
    ),
  ]);
  const midias = await carregar(
    'Arquivos',
    async () =>
      (
        await Promise.all(
          conteudo.acervo.map((item) =>
            container.repositories.archiveMedia.findByArchiveItemId(item.id),
          ),
        )
      )
        .flat()
        .filter((midia) => midia.tenantId === ctx.tenantId && !midia.deletedAt),
    [],
  );

  return {
    ctx,
    container,
    event,
    pode,
    erros,
    carregar,
    noticias: pode('news:read') ? conteudo.noticias.filter((item) => !item.deletedAt) : [],
    avisos: pode('announcement:read') ? conteudo.avisos.filter((item) => !item.deletedAt) : [],
    acervo: conteudo.acervo,
    midias,
    gestao: gestoes.find((gestao) => dentroDoPeriodo(gestao, event.dataInicio)) ?? null,
    entidades,
  };
}
