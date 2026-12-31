import 'server-only';
import type { Event, Member } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KIND_LABELS } from '@vl6/shared';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

/**
 * Roteiros de acompanhamento da Gestão VL6 (decisão de Luís, 19/12/2026):
 * cada item mostra os passos feitos e o que falta, quem cuida e se está
 * atrasado. Tudo calculado do que já está gravado; nada novo no banco.
 */
export interface PassoRoteiro {
  nome: string;
  feito: boolean;
}

export interface ItemRoteiro {
  id: string;
  titulo: string;
  detalhe: string;
  passos: PassoRoteiro[];
  atrasado: boolean;
  href: string;
  /** Texto do botão que leva à tela onde o passo é feito. */
  acao: string;
}

export interface Roteiro {
  titulo: string;
  responsavel: string;
  explicacao: string;
  itens: ItemRoteiro[];
  /** Total de itens pendentes, inclusive os que não couberam na lista. */
  total: number;
}

const DIA = 24 * 60 * 60 * 1000;

/** O que falta para a ficha do Irmão estar completa (decisão de 19/12/2026). */
export function faltasDaFicha(m: Member): string[] {
  const faltas: string[] = [];
  if (!m.cim) faltas.push('CIM');
  if (!m.dataNascimento) faltas.push('nascimento');
  if (!m.dataIniciacao) faltas.push('iniciação');
  if ((m.grau === 'companheiro' || m.grau === 'mestre') && !m.dataElevacao) faltas.push('elevação');
  if (m.grau === 'mestre' && !m.dataExaltacao) faltas.push('exaltação');
  if (!m.whatsapp) faltas.push('WhatsApp');
  if (!m.email) faltas.push('e-mail');
  if (!m.fotoUrl) faltas.push('foto');
  return faltas;
}

/** Novo Irmão: cadastro, acesso ao Portal e ficha completa. */
export async function roteiroNovoIrmao(tenantId: string, limite = 8): Promise<Roteiro> {
  const ativos = (await todosOsIrmaos(tenantId)).filter(
    (m) => m.situacao === 'ativo' && m.contaTeste !== true,
  );
  const agora = Date.now();
  const pendentes = ativos
    .map((m) => {
      const faltas = faltasDaFicha(m);
      return { m, faltas, acesso: Boolean(m.userId) };
    })
    .filter((x) => x.faltas.length > 0 || !x.acesso)
    .sort((a, b) => b.m.createdAt.getTime() - a.m.createdAt.getTime());
  return {
    titulo: 'Novo Irmão',
    responsavel: 'Secretário',
    explicacao:
      'Cada Irmão ativo passa por três passos: cadastro, acesso ao Portal e ficha completa. Atrasado quando passa de 30 dias sem terminar.',
    total: pendentes.length,
    itens: pendentes.slice(0, limite).map(({ m, faltas, acesso }) => ({
      id: m.id,
      titulo: m.nomeCompleto,
      detalhe: faltas.length ? `Falta: ${faltas.join(', ')}` : 'Ficha completa',
      passos: [
        { nome: 'Cadastro', feito: true },
        { nome: 'Acesso', feito: acesso },
        { nome: 'Ficha completa', feito: faltas.length === 0 },
      ],
      atrasado: agora - m.createdAt.getTime() > 30 * DIA,
      href: `/admin/pessoas/irmaos/${m.id}`,
      acao: 'Abrir a ficha',
    })),
  };
}

/**
 * Empréstimo da Biblioteca: pedido, retirada e devolução. Cuida o
 * Bibliotecário. Atrasado quando passa da data de devolver, ou quando o
 * pedido aprovado fica 7 dias sem retirada.
 */
export async function roteiroEmprestimo(tenantId: string, limite = 8): Promise<Roteiro> {
  const c = createServerContainer();
  const abertos = (
    await c.repositories.libraryCirculation.listLoansByTenant(tenantId).catch(() => [])
  )
    .filter((l) => ['solicitado', 'aprovado', 'retirado', 'atrasado'].includes(l.statusEmprestimo))
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
  const itens = await Promise.all(
    abertos.slice(0, limite).map(async (l) => {
      const livro = await c.repositories.libraryItem.findById(l.libraryItemId).catch(() => null);
      return { l, livro };
    }),
  );
  const agora = Date.now();
  const dataBr = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(d);
  return {
    titulo: 'Empréstimo',
    responsavel: 'Bibliotecário',
    explicacao:
      'Cada empréstimo passa por três passos: pedido aprovado, livro retirado e livro devolvido. Atrasado quando passa da data de devolver, ou quando o pedido aprovado fica 7 dias sem retirada.',
    total: abertos.length,
    itens: itens.map(({ l, livro }) => {
      const retirado = l.statusEmprestimo === 'retirado' || l.statusEmprestimo === 'atrasado';
      const aprovado = retirado || l.statusEmprestimo === 'aprovado';
      const atrasado = retirado
        ? l.dueAt.getTime() < agora
        : aprovado && l.approvedAt !== null && agora - l.approvedAt.getTime() > 7 * DIA;
      return {
        id: l.id,
        titulo: `${livro?.titulo ?? 'Livro'} · ${l.borrowerName}`,
        detalhe: retirado
          ? `Devolver até ${dataBr(l.dueAt)}`
          : aprovado
            ? 'Aprovado, aguardando retirada'
            : 'Pedido aguardando aprovação',
        passos: [
          { nome: 'Aprovado', feito: aprovado },
          { nome: 'Retirado', feito: retirado },
          { nome: 'Devolvido', feito: false },
        ],
        atrasado,
        href: '/admin/acervo/biblioteca/emprestimos',
        acao: retirado ? 'Registrar devolução' : aprovado ? 'Registrar retirada' : 'Aprovar pedido',
      };
    }),
  };
}

export interface LinhaSessao {
  id: string;
  tipo: string;
  quando: Date;
  titulo: string;
  situacao: string;
  atrasado: boolean;
  href: string;
}

/**
 * Agenda: o que vem aí (com convocação) e o que já passou. Sessão sem
 * conteúdo se encerra quando passa; evento sem notícia fica "aguardando
 * conteúdo" e atrasa depois de 3 dias, mas pode ser encerrado assim.
 */
export async function carregarAgenda(tenantId: string): Promise<{
  proximas: LinhaSessao[];
  passadas: LinhaSessao[];
}> {
  const c = createServerContainer();
  const agora = new Date();
  const [eventos, noticias, avisos] = await Promise.all([
    c.repositories.event
      .listInRange(
        tenantId,
        new Date(agora.getTime() - 180 * DIA),
        new Date(agora.getTime() + 90 * DIA),
      )
      .catch(() => [] as Event[]),
    c.repositories.news
      .listAll(tenantId, { limit: 100 })
      .then((p) => p.items)
      .catch(() => []),
    c.repositories.announcement.listAll(tenantId).catch(() => []),
  ]);
  const comNoticia = new Set(noticias.filter((n) => n.eventId).map((n) => n.eventId));
  const comAviso = new Set(avisos.filter((a) => a.eventId).map((a) => a.eventId));
  const rotulo = (e: Event) => EVENT_KIND_LABELS[e.tipo] ?? e.tipo;
  const proximas = eventos
    .filter((e) => e.dataInicio >= agora)
    .slice(0, 10)
    .map((e) => ({
      id: e.id,
      tipo: rotulo(e),
      quando: e.dataInicio,
      titulo: e.titulo,
      situacao: comAviso.has(e.id) || comNoticia.has(e.id) ? 'Agendada e divulgada' : 'Agendada',
      atrasado: false,
      href: `/admin/publicacoes/${e.id}`,
    }));
  const passadas = eventos
    .filter((e) => e.dataInicio < agora && e.tipo !== 'recesso' && e.tipo !== 'aniversario')
    .sort((a, b) => b.dataInicio.getTime() - a.dataInicio.getTime())
    .slice(0, 20)
    .map((e) => {
      const temConteudo = comNoticia.has(e.id);
      const sessao = e.tipo === 'sessao';
      const dias = (agora.getTime() - e.dataInicio.getTime()) / DIA;
      return {
        id: e.id,
        tipo: rotulo(e),
        quando: e.dataInicio,
        titulo: e.titulo,
        situacao: temConteudo ? 'Com notícia' : sessao ? 'Encerrada' : 'Aguardando conteúdo',
        atrasado: !temConteudo && !sessao && dias > 3,
        href: `/admin/publicacoes/${e.id}`,
      };
    });
  return { proximas, passadas };
}
