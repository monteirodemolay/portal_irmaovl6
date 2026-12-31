import 'server-only';
import { hasPermission, type AuthContext, type Event } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { listarNoticiasPublicadas, type NoticiaPublicada } from '@/lib/content/noticias-publicadas';
import type { CurrentSession } from '@/lib/auth/get-current-session';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { loadArchiveSearchResults } from '@/modules/archive/lib/search-archive';
import type { ArchiveSearchResult } from '@/modules/archive/lib/archive-search-match';
import { ADMIN_AREAS, ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { canUseAdminTool } from '@/modules/admin/lib/admin-workspace';
import { filtrar, type GrupoBusca, type ResultadoBusca } from './busca-site';
import { criarMemoriaCurta } from './memoria-curta';
import { palavraTituloPadrao, publicEditorialCategory, toPublicEditorialItem } from './public-home';

// Cota grátis do banco: cada lista é lida uma vez e serve a todas as
// buscas da instância por alguns minutos; digitar não relê nada. A
// permissão é conferida a cada busca, antes de abrir a lista guardada.
const DEZ_MINUTOS = 10 * 60 * 1000;
const FIM_DA_JANELA_DE_AGENDA_MS = 210 * 86_400_000;

interface IrmaoDaBusca {
  memberId: string;
  nome: string;
  detalhe: string;
  /** Só o que o Diretório já mostra: o bloco voluntário vem filtrado. */
  texto: string;
}

const irmaosGuardados = criarMemoriaCurta<IrmaoDaBusca[]>(DEZ_MINUTOS);
const agendaGuardada = criarMemoriaCurta<Event[]>(DEZ_MINUTOS);
const acervoGuardado = criarMemoriaCurta<ArchiveSearchResult[]>(DEZ_MINUTOS);

function dataBr(data: Date | null, comDiaDaSemana = false): string | null {
  if (!data) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(comDiaDaSemana ? { weekday: 'long' as const } : {}),
  }).format(data);
}

/** Matéria de categoria pública; o resto é só para Irmãos. */
const ehPublica = (item: NoticiaPublicada) => publicEditorialCategory(item) !== null;

/**
 * Título, resumo curto e data. O corpo da matéria não entra na busca: o
 * texto guardado pode ser a versão completa, que o Site não mostra.
 */
function noticiaParaResultado(item: NoticiaPublicada): ResultadoBusca {
  const publico = toPublicEditorialItem({ ...item, conteudoHtml: '' });
  return {
    href: publico?.href ?? '/portal/palavra-e-noticias',
    titulo:
      publico?.categoria === 'Palavra do Venerável'
        ? palavraTituloPadrao(item.titulo.trim())
        : item.titulo.trim(),
    detalhe: dataBr(item.dataPublicacao),
  };
}

export async function buscarNoticias(
  tenantId: string,
  termo: string,
  comLogin: boolean,
): Promise<GrupoBusca[]> {
  const itens = (await listarNoticiasPublicadas(tenantId)).filter(
    (item) => item.publicado && !item.deletedAt && (comLogin || ehPublica(item)),
  );
  const ehPalavra = (item: NoticiaPublicada) =>
    publicEditorialCategory(item) === 'Palavra do Venerável';
  const grupo = (titulo: string, lista: NoticiaPublicada[]): GrupoBusca => ({
    titulo,
    itens: filtrar(
      lista,
      termo,
      (item) => item.titulo,
      // Subtítulo longo é começo de texto colado, que o Site não mostra.
      (item) => {
        const subtitulo = item.subtitulo?.trim() ?? '';
        return subtitulo.length <= 200 ? subtitulo : '';
      },
    ).map(noticiaParaResultado),
  });
  return [
    grupo(
      'Notícias',
      itens.filter((item) => !ehPalavra(item)),
    ),
    grupo('Palavra do Venerável', itens.filter(ehPalavra)),
  ];
}

async function buscarIrmaos(ctx: AuthContext, termo: string): Promise<GrupoBusca> {
  const irmaos = await irmaosGuardados(ctx.tenantId, async () => {
    const resultado = await createServerContainer().useCases.searchDirectory.execute(ctx, {});
    if (!resultado.ok) throw new Error('Diretório indisponível.');
    const textos = new Map(
      resultado.value.searchSuggestions.map((s) => [s.href.split('/').pop() ?? '', s.text ?? '']),
    );
    return resultado.value.items
      .map((irmao) => ({
        memberId: irmao.memberId,
        nome: irmao.nomeCompleto,
        detalhe:
          irmao.situacao === 'falecido' ? 'In Memoriam' : (irmao.cargoAtual ?? 'Abrir o perfil'),
        texto: textos.get(irmao.memberId) ?? '',
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });
  return {
    titulo: 'Irmãos',
    itens: filtrar(
      irmaos,
      termo,
      (irmao) => irmao.nome,
      (irmao) => irmao.texto,
    ).map((irmao) => ({
      href: `/portal/comunidade/${irmao.memberId}`,
      titulo: irmao.nome,
      detalhe: irmao.detalhe,
    })),
  };
}

async function buscarAgenda(ctx: AuthContext, termo: string): Promise<GrupoBusca> {
  const agora = new Date();
  const eventos = await agendaGuardada(ctx.tenantId, () =>
    createServerContainer().useCases.listEventsInRange.execute(ctx, {
      from: agora,
      to: new Date(agora.getTime() + FIM_DA_JANELA_DE_AGENDA_MS),
    }),
  );
  const futuros = eventos
    .filter((evento) => evento.dataInicio >= agora)
    .sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime());
  return {
    titulo: 'Agenda',
    itens: filtrar(
      futuros,
      termo,
      (evento) => evento.titulo,
      (evento) => evento.local ?? '',
    ).map((evento) => ({
      href: `/eventos/${evento.id}`,
      titulo: evento.titulo,
      detalhe: dataBr(evento.dataInicio, true),
    })),
  };
}

/** Quem tem o mesmo papel e as mesmas permissões vê a mesma lista. */
function chaveDoAcervo({ authContext: ctx, role }: CurrentSession): string {
  const permissoes = (
    [
      'file:read',
      'libraryItem:read',
      'gallery:read',
      'archiveCatalog:read',
      'archiveItem:read',
    ] as const
  ).filter((permissao) => hasPermission(ctx, permissao));
  const papel = role ? [role.chave, ...[...role.permissoes].sort()].join(',') : 'sem-papel';
  return `${ctx.tenantId}|${papel}|${permissoes.join(',')}`;
}

async function buscarAcervo(session: CurrentSession, termo: string): Promise<GrupoBusca> {
  const itens = await acervoGuardado(chaveDoAcervo(session), () =>
    loadArchiveSearchResults(session.authContext, createServerContainer(), session.role),
  );
  return {
    titulo: 'Biblioteca e Memória',
    itens: filtrar(
      // As matérias já têm grupo próprio, com o endereço do Site.
      itens.filter((item) => item.kind !== 'noticia'),
      termo,
      (item) => item.title,
      (item) => `${item.description} ${item.catalogText ?? ''}`,
    ).map((item) => ({ href: item.href, titulo: item.title, detalhe: item.description })),
  };
}

function buscarTelasDaGestao(session: CurrentSession, termo: string): GrupoBusca {
  const telas = canSeeGestao(session.role)
    ? ADMIN_TOOLS.filter((tela) => canUseAdminTool(tela, session.authContext, session.role))
    : [];
  return {
    titulo: 'Gestão',
    itens: filtrar(
      telas,
      termo,
      (tela) => tela.label,
      (tela) => tela.description ?? '',
    ).map((tela) => ({
      href: tela.href,
      titulo: tela.label,
      detalhe: ADMIN_AREAS[tela.area].title,
    })),
  };
}

/** O que só existe com login. Cada fonte exige a permissão da tela dela. */
export function buscasDoPortal(
  session: CurrentSession,
  termo: string,
): (() => Promise<GrupoBusca>)[] {
  const ctx = session.authContext;
  return [
    ...(hasPermission(ctx, 'memberDirectory:read') ? [() => buscarIrmaos(ctx, termo)] : []),
    ...(hasPermission(ctx, 'event:read') ? [() => buscarAgenda(ctx, termo)] : []),
    () => buscarAcervo(session, termo),
    async () => buscarTelasDaGestao(session, termo),
  ];
}
