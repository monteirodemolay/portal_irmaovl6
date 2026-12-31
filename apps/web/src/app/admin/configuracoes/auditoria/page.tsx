import Link from '@/components/link';
import { hasPermission, type AuditAction } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ENTITY_HREF,
  AUDIT_ENTITY_LABELS,
} from '@/lib/audit/audit-action-label';
import { calcularDiferencas, nomeDoRegistro } from '@/lib/audit/diferencas';
import { nomesDasContas } from '@/lib/audit/nomes-das-contas';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { AbasMetricas, FORMATO_DATA_HORA } from '@/modules/metricas/components/pecas';
import { rotuloDoCaminho } from '@/modules/metricas/lib/rotulos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Auditoria · Gestão VL6' };

type Busca = {
  quem?: string;
  modulo?: string;
  acao?: string;
  de?: string;
  ate?: string;
  registro?: string;
  cursor?: string;
};

function texto(v: string | undefined): string | undefined {
  const t = v?.trim();
  return t ? t : undefined;
}

function dataDe(v: string | undefined, fimDoDia: boolean): Date | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  return new Date(`${v}T${fimDoDia ? '23:59:59' : '00:00:00'}-03:00`);
}

const ACOES_FILTRO: AuditAction[] = [
  'create',
  'update',
  'delete',
  'restore',
  'member_report_exported',
];

/**
 * Auditoria (19/12/2026): quem fez o quê, em qual tela, de qual aparelho e
 * quando, com o antes e o depois campo a campo. Filtra por pessoa, módulo,
 * ação e período; `registro` mostra só o histórico de um cadastro.
 */
export default async function AuditoriaPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const session = await requirePagePermission('auditLog:read');
  const tenantId = session.authContext.tenantId;
  const p = await searchParams;
  const filtros = {
    usuarioId: texto(p.quem),
    entidade: texto(p.modulo),
    acao: texto(p.acao),
    entidadeId: texto(p.registro),
    desde: dataDe(p.de, false),
    ate: dataDe(p.ate, true),
  };

  const container = createServerContainer();
  const [pagina, nomes] = await Promise.all([
    container.useCases.listAuditLog.execute(session.authContext, filtros, {
      limit: 40,
      cursor: texto(p.cursor),
    }),
    nomesDasContas(tenantId).catch(() => ({}) as Record<string, string>),
  ]);
  const soAuditoria = !hasPermission(session.authContext, 'tenant:manage');

  const umRegistro = Boolean(filtros.entidadeId);
  const nomeDoUnico = umRegistro
    ? pagina.items.map((e) => nomeDoRegistro(e.valorAnterior, e.valorNovo)).find(Boolean)
    : null;

  const pessoas = Object.entries(nomes)
    .filter(([id]) => id !== 'self-claim')
    .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  const modulos = Object.entries(AUDIT_ENTITY_LABELS).sort((a, b) =>
    a[1].localeCompare(b[1], 'pt-BR'),
  );

  const maisAntigos = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v && k !== 'cursor') maisAntigos.set(k, v);
  if (pagina.nextCursor) maisAntigos.set('cursor', pagina.nextCursor);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Métricas e Auditoria</p>
          <h1 className={ui.titulo}>
            {umRegistro ? `Histórico: ${nomeDoUnico ?? 'registro'}` : 'Auditoria'}
          </h1>
          <p className={`${ui.texto} mt-1`}>
            {umRegistro
              ? 'Tudo o que aconteceu com este cadastro, do mais novo ao mais antigo.'
              : 'Quem mudou o quê, em qual tela, de qual aparelho e quando.'}
          </p>
        </div>
        <AjudaBotao titulo="Como usar a Auditoria">
          Cada linha é uma mudança. Toque em &quot;Ver o que mudou&quot; para ver o antes e o depois
          de cada campo. Use os filtros para achar o que um Irmão fez, as exclusões ou um período.
          Os registros ficam guardados por 2 anos. Ninguém consegue apagar ou editar a Auditoria.
        </AjudaBotao>
      </header>

      <AbasMetricas atual="/admin/configuracoes/auditoria" soAuditoria={soAuditoria} />

      {umRegistro ? (
        <p className="m-0">
          <Link href="/admin/configuracoes/auditoria" className={ui.secundario}>
            Ver toda a Auditoria
          </Link>
        </p>
      ) : (
        <form method="get" className={`${ui.cartao} grid gap-3 sm:grid-cols-2 lg:grid-cols-3`}>
          <label className="grid gap-1 text-sm font-bold text-[#0b1f3a]">
            Quem fez
            <select name="quem" defaultValue={filtros.usuarioId ?? ''} className={ui.campo}>
              <option value="">Todos</option>
              {pessoas.map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold text-[#0b1f3a]">
            Módulo
            <select name="modulo" defaultValue={filtros.entidade ?? ''} className={ui.campo}>
              <option value="">Todos</option>
              {modulos.map(([chave, nome]) => (
                <option key={chave} value={chave}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold text-[#0b1f3a]">
            Ação
            <select name="acao" defaultValue={filtros.acao ?? ''} className={ui.campo}>
              <option value="">Todas</option>
              {ACOES_FILTRO.map((a) => (
                <option key={a} value={a}>
                  {AUDIT_ACTION_LABELS[a]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold text-[#0b1f3a]">
            De
            <input type="date" name="de" defaultValue={p.de ?? ''} className={ui.campo} />
          </label>
          <label className="grid gap-1 text-sm font-bold text-[#0b1f3a]">
            Até
            <input type="date" name="ate" defaultValue={p.ate ?? ''} className={ui.campo} />
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className={ui.primario}>
              Filtrar
            </button>
            <Link href="/admin/configuracoes/auditoria" className={ui.secundario}>
              Limpar
            </Link>
          </div>
        </form>
      )}

      {pagina.items.length === 0 ? (
        <p className={`${ui.cartao} ${ui.texto} m-0`}>
          Nenhuma mudança encontrada com estes filtros.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {pagina.items.map((e) => {
            const diferencas = calcularDiferencas(e.valorAnterior, e.valorNovo);
            const nomeRegistro = nomeDoRegistro(e.valorAnterior, e.valorNovo);
            const hrefRegistro = AUDIT_ENTITY_HREF[e.entidade]?.(e.entidadeId);
            const exclusao = e.acao === 'delete';
            return (
              <li
                key={e.id}
                className={`${ui.cartao} ${exclusao ? 'border-amber-300 bg-amber-50/70' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={ui.rotulo}>
                      {AUDIT_ENTITY_LABELS[e.entidade] ?? e.entidade} ·{' '}
                      {AUDIT_ACTION_LABELS[e.acao] ?? e.acao}
                    </p>
                    <p className="m-0 mt-1 text-base font-extrabold text-[#0b1f3a] [overflow-wrap:anywhere]">
                      {nomeRegistro ?? 'Registro sem nome'}
                    </p>
                  </div>
                  <p className="m-0 text-sm font-bold text-[#0b1f3a]">
                    {FORMATO_DATA_HORA.format(new Date(e.timestamp))}
                  </p>
                </div>
                <p className="m-0 mt-2 text-sm text-[#43536b] [overflow-wrap:anywhere]">
                  <strong>Quem:</strong> {nomes[e.usuarioId] ?? e.usuarioId}
                  {e.tela ? (
                    <>
                      {' · '}
                      <strong>Tela:</strong> {rotuloDoCaminho(e.tela)}
                    </>
                  ) : null}
                  {e.dispositivo ? (
                    <>
                      {' · '}
                      <strong>Aparelho:</strong> {e.dispositivo}
                    </>
                  ) : null}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold">
                  {diferencas.length > 0 ? (
                    <details className="w-full">
                      <summary className="min-h-10 cursor-pointer text-[#0b1f3a] underline">
                        Ver o que mudou ({diferencas.length} campo
                        {diferencas.length === 1 ? '' : 's'})
                      </summary>
                      <div className="mt-2 overflow-x-auto">
                        <table className="vl6-tabela w-full min-w-[480px] border-collapse text-left text-sm font-normal">
                          <thead>
                            <tr className="border-b border-[#e7dfca] text-[#5b687d]">
                              <th className="py-2 pr-3 font-bold">Campo</th>
                              <th className="py-2 pr-3 font-bold">Antes</th>
                              <th className="py-2 font-bold">Depois</th>
                            </tr>
                          </thead>
                          <tbody>
                            {diferencas.map((d) => (
                              <tr key={d.campo} className="border-b border-[#f1ead6] align-top">
                                <td
                                  data-rotulo="Campo"
                                  className="py-2 pr-3 font-semibold text-[#0b1f3a]"
                                >
                                  {d.rotulo}
                                </td>
                                <td
                                  data-rotulo="Antes"
                                  className="py-2 pr-3 text-[#6b2737] [overflow-wrap:anywhere]"
                                >
                                  {d.antes}
                                </td>
                                <td
                                  data-rotulo="Depois"
                                  className="py-2 text-[#1f4d3a] [overflow-wrap:anywhere]"
                                >
                                  {d.depois}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  ) : null}
                  {!umRegistro ? (
                    <Link
                      href={`/admin/configuracoes/auditoria?modulo=${encodeURIComponent(e.entidade)}&registro=${encodeURIComponent(e.entidadeId)}`}
                      className="underline"
                    >
                      Histórico deste registro
                    </Link>
                  ) : null}
                  {hrefRegistro && !exclusao ? (
                    <Link href={hrefRegistro} className="underline">
                      Abrir o registro
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pagina.hasMore && pagina.nextCursor ? (
        <p className="m-0">
          <Link
            href={`/admin/configuracoes/auditoria?${maisAntigos.toString()}`}
            className={ui.secundario}
          >
            Ver mais antigos
          </Link>
        </p>
      ) : null}
    </div>
  );
}
