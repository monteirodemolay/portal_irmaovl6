import 'server-only';
import {
  ACTIVITY_ROLES,
  ACTIVITY_ROLE_LABELS,
  BUSINESS_PAGE_KINDS,
  isActiveActivity,
  type ActivityRole,
  type AuthContext,
  type BusinessActor,
  type BusinessPageKind,
  type BusinessResume,
} from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import type { CentralEmploymentEntryValues } from '@vl6/shared';
import { CURRICULO_PASSADO_AO_PERFIL, paginaDaEmpresa } from '@/lib/membership/curriculo-unico';
import { paraMesAno } from '@/lib/membership/periodo-do-curriculo';
import { paginaVazia } from '@/modules/business/actions/form';
import { invalidarBusiness } from './snapshot';

export interface PedidoDoEmprego {
  /** Tipo da página a criar (botão "+"). */
  novaPagina: BusinessPageKind | null;
  /** Como incluir o Irmão na página da empresa. */
  vinculo: ActivityRole | null;
}

/** Pedidos que vêm junto de cada emprego e não ficam guardados no perfil. */
export function lerPedidos(bruto: unknown): Map<string, PedidoDoEmprego> {
  const pedidos = new Map<string, PedidoDoEmprego>();
  if (!Array.isArray(bruto)) return pedidos;
  for (const item of bruto as Array<Record<string, unknown> | null>) {
    if (typeof item?.id !== 'string') continue;
    const novaPagina = (BUSINESS_PAGE_KINDS as readonly unknown[]).includes(item.novaPagina)
      ? (item.novaPagina as BusinessPageKind)
      : null;
    const vinculo = (ACTIVITY_ROLES as readonly unknown[]).includes(item.vinculo)
      ? (item.vinculo as ActivityRole)
      : null;
    if (novaPagina || vinculo) pedidos.set(item.id, { novaPagina, vinculo });
  }
  return pedidos;
}

/**
 * Liga os empregos do perfil às páginas do VL6 Business. Empresa com página de
 * mesmo nome é só ligada, nunca duplicada. `dono` é o Irmão do cadastro, para
 * que ele possa completar a página mesmo quando a Gestão fez o lançamento.
 */
export async function ligarEmpregosAoBusiness({
  container,
  authContext,
  dono,
  empregos,
  pedidos,
}: {
  container: ServerContainer;
  authContext: AuthContext;
  dono: BusinessActor;
  empregos: CentralEmploymentEntryValues[];
  pedidos: Map<string, PedidoDoEmprego>;
}): Promise<CentralEmploymentEntryValues[]> {
  if (!empregos.some((e) => e.pageId || pedidos.get(e.id)?.novaPagina)) return empregos;
  const paginas = await container.businessRepositories.pages.listByTenant(authContext.tenantId);
  const saida: CentralEmploymentEntryValues[] = [];
  let criou = false;
  for (const emprego of empregos) {
    if (emprego.pageId) {
      // Página de outra Loja ou inexistente não fica ligada.
      const existe = paginas.some((p) => p.id === emprego.pageId);
      saida.push({ ...emprego, pageId: existe ? emprego.pageId : null });
      continue;
    }
    const tipo = pedidos.get(emprego.id)?.novaPagina;
    if (!tipo) {
      saida.push(emprego);
      continue;
    }
    let pagina = paginaDaEmpresa(paginas, emprego.empresa);
    if (!pagina) {
      pagina = await container.useCases.business.savePage(
        authContext,
        dono,
        paginaVazia(tipo, emprego.empresa),
      );
      paginas.push(pagina);
      criou = true;
    }
    saida.push({ ...emprego, pageId: pagina.id });
  }
  if (criou) invalidarBusiness(authContext.tenantId);
  return saida;
}

/**
 * Inclui o Irmão na lista de Irmãos ligados à página da empresa, com a mesma
 * atividade usada pelo VL6 Business. Quem já está na página não entra de novo.
 * `actor` é quem salvou: pela Gestão, a atividade fica sem o aceite do Irmão,
 * como já acontece no Business. Devolve quantos vínculos foram criados.
 */
export async function vincularIrmaoAsEmpresas({
  container,
  authContext,
  actor,
  memberId,
  profissao,
  empregos,
  pedidos,
}: {
  container: ServerContainer;
  authContext: AuthContext;
  actor: BusinessActor;
  memberId: string;
  profissao: string | null;
  empregos: CentralEmploymentEntryValues[];
  pedidos: Map<string, PedidoDoEmprego>;
}): Promise<number> {
  const aIncluir = empregos.filter((e) => e.atual && e.pageId && pedidos.get(e.id)?.vinculo);
  if (aIncluir.length === 0) return 0;
  const atividades = await container.businessRepositories.activities.listByTenant(
    authContext.tenantId,
  );
  const jaNaPagina = new Set(
    atividades.filter((a) => a.memberId === memberId && isActiveActivity(a)).map((a) => a.pageId),
  );
  let criados = 0;
  for (const emprego of aIncluir) {
    if (jaNaPagina.has(emprego.pageId!)) continue;
    const como = pedidos.get(emprego.id)!.vinculo!;
    const cargo = emprego.cargo?.trim() || null;
    await container.useCases.business.saveActivity(authContext, actor, {
      memberId,
      pageId: emprego.pageId!,
      como,
      ocupacao: (cargo ?? profissao?.trim()) || ACTIVITY_ROLE_LABELS[como],
      ocupacaoCbo: null,
      funcao: cargo,
      setor: null,
      unidadeId: null,
      locais: [],
      registroProfissional: null,
      especialidades: null,
      convenios: null,
      familiarNome: null,
      telefonePessoalVisivel: false,
      inicio: paraMesAno(emprego.dataInicio, emprego.inicioSemMes) || null,
      fim: null,
      aceitouRegras: actor.memberId === memberId,
    });
    jaNaPagina.add(emprego.pageId!);
    criados += 1;
  }
  if (criados > 0) invalidarBusiness(authContext.tenantId);
  return criados;
}

/**
 * Depois que o perfil foi salvo com a lista já unida, esvazia no currículo o
 * que passou para lá, para existir um cadastro só.
 */
export async function passarCurriculoAoPerfil({
  container,
  authContext,
  dono,
  curriculo,
  mostrarPerfil,
  lattesNoPerfil,
}: {
  container: ServerContainer;
  authContext: AuthContext;
  dono: BusinessActor;
  curriculo: BusinessResume;
  mostrarPerfil: boolean;
  lattesNoPerfil: boolean;
}): Promise<void> {
  const {
    id,
    tenantId: _t,
    createdAt: _c,
    updatedAt: _u,
    createdBy: _cb,
    updatedBy: _ub,
    deletedAt: _d,
    status: _s,
    ativo: _a,
    ownerMemberId: _o,
    autorizacaoConfirmadaEm: _ac,
    venceEm: _v,
    ...dados
  } = curriculo;
  await container.useCases.business.saveResume(
    authContext,
    dono,
    {
      ...dados,
      ...CURRICULO_PASSADO_AO_PERFIL,
      lattesUrl: lattesNoPerfil ? null : dados.lattesUrl,
      usaDadosDoPerfil: mostrarPerfil,
      autorizacaoConfirmada: false,
    },
    id,
  );
  invalidarBusiness(authContext.tenantId);
}
