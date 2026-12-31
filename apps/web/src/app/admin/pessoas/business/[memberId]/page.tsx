import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  ACTIVITY_ROLE_LABELS,
  AVAILABILITY_LABELS,
  isActiveActivity,
  isJobOpen,
  isResumeActive,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import {
  encerrarAtividadeAction,
  encerrarVagaAction,
  removerAtividadeAction,
  removerCurriculoAction,
} from '@/modules/business/actions/business-actions';
import { ActivityForm } from '@/modules/business/components/activity-form';
import { FormBusiness } from '@/modules/business/components/form-status';
import {
  ajuda,
  botaoSecundario,
  campo,
  card,
  linkAcao,
  subtitulo,
  texto,
  titulo,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'VL6 Business do Irmão' };

const remover = 'min-h-11 text-sm font-bold text-[#8a1c1c] underline';

/**
 * Tudo o que um Irmão tem no VL6 Business, para a Administração corrigir ou
 * remover (pedido de Luís, 30/12/2026: nada espera aprovação, mas a
 * Administração consegue modificar qualquer coisa). O Irmão recebe aviso e a
 * alteração fica na Auditoria.
 */
export default async function BusinessDoIrmaoPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const session = await requirePagePermission('member:manage');
  const { tenantId } = session.authContext;
  const { memberId } = await params;
  const [snap, member] = await Promise.all([
    getBusinessSnapshot(tenantId),
    createServerContainer().repositories.member.findById(memberId),
  ]);
  if (!member || member.tenantId !== tenantId || member.deletedAt) notFound();

  const now = new Date();
  const paginas = new Map(snap.pages.map((p) => [p.id, p]));
  const atividades = snap.activities.filter((a) => a.memberId === memberId && a.deletedAt === null);
  const criadas = snap.pages.filter(
    (p) =>
      p.criadaPorMemberId === memberId &&
      p.deletedAt === null &&
      !atividades.some((a) => a.pageId === p.id),
  );
  const curriculos = snap.resumes.filter(
    (r) => r.ownerMemberId === memberId && r.deletedAt === null,
  );
  const vagas = snap.jobs.filter(
    (j) => j.publicadaPorMemberId === memberId && j.deletedAt === null,
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <div>
        <Link
          href={`/comunidade/${memberId}`}
          className="text-sm font-bold text-[#43536b] underline"
        >
          ← Perfil do Irmão
        </Link>
        <h1 className={`${titulo} mt-2 break-words`}>VL6 Business do Ir. {member.nomeCompleto}</h1>
        <p className={texto}>
          Nada aqui esperou aprovação. Corrija ou remova o que for preciso: o Irmão recebe um aviso
          e a alteração fica na Auditoria.
        </p>
      </div>

      <div className={card}>
        <h2 className={subtitulo}>Atividades</h2>
        {atividades.length === 0 && <p className={ajuda}>Nenhuma atividade cadastrada.</p>}
        <ul className="m-0 mt-3 grid list-none gap-3 p-0">
          {atividades.map((a) => {
            const pagina = a.pageId ? paginas.get(a.pageId) : null;
            const ativa = isActiveActivity(a);
            return (
              <li key={a.id} className="min-w-0 rounded-2xl bg-[#fbf8f0] p-3">
                <p className="m-0 break-words font-extrabold text-[#0b1f3a]">
                  {pagina?.nome ?? a.ocupacao}
                </p>
                <p className="m-0 text-sm text-[#43536b]">
                  {[
                    a.funcao ?? a.ocupacao,
                    ACTIVITY_ROLE_LABELS[a.como],
                    ativa ? null : 'encerrada',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-2 flex min-w-0 flex-wrap items-end gap-3">
                  {pagina && pagina.deletedAt === null && (
                    <Link href={`/business/${pagina.id}/editar`} className={linkAcao}>
                      Corrigir a página
                    </Link>
                  )}
                  {ativa && (
                    <FormBusiness
                      action={encerrarAtividadeAction}
                      rotuloBotao="Encerrar vínculo"
                      classeBotao={botaoSecundario}
                      className="flex flex-wrap items-end gap-2"
                    >
                      <input type="hidden" name="activityId" value={a.id} />
                      <label className="grid gap-1 text-xs font-bold">
                        Saiu em (mês e ano)
                        <input type="month" name="fim" className={campo} />
                      </label>
                    </FormBusiness>
                  )}
                  <FormBusiness
                    action={removerAtividadeAction}
                    rotuloBotao="Remover"
                    classeBotao={remover}
                    className="flex"
                  >
                    <input type="hidden" name="activityId" value={a.id} />
                  </FormBusiness>
                </div>
              </li>
            );
          })}
        </ul>
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2 font-extrabold text-[#0b1f3a]">
            + Incluir atividade para este Irmão
          </summary>
          <ActivityForm irmaos={[{ id: member.id, nome: member.nomeCompleto }]} />
        </details>
      </div>

      {criadas.length > 0 && (
        <div className={card}>
          <h2 className={subtitulo}>Outras páginas que ele criou</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {criadas.map((p) => (
              <Link key={p.id} href={`/business/${p.id}/editar`} className={linkAcao}>
                {p.nome}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className={card}>
        <h2 className={subtitulo}>Currículo e indicados</h2>
        <p className={ajuda}>
          Formações, certificados e empregos se corrigem no perfil do Irmão, pela canetinha de
          Trabalho e formação.
        </p>
        {curriculos.length === 0 && <p className={ajuda}>Nenhum currículo cadastrado.</p>}
        <ul className="m-0 mt-3 grid list-none gap-3 p-0">
          {curriculos.map((r) => (
            <li key={r.id} className="min-w-0 rounded-2xl bg-[#fbf8f0] p-3">
              <p className="m-0 break-words font-extrabold text-[#0b1f3a]">
                {r.tipo === 'irmao'
                  ? 'Currículo do Irmão'
                  : `${r.indicadoNome} (${r.indicadoParentesco ?? 'indicado'})`}
              </p>
              <p className="m-0 text-sm text-[#43536b]">
                {isResumeActive(r, now) ? AVAILABILITY_LABELS[r.disponibilidade] : 'Vencido'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Link href={`/business/curriculo?id=${r.id}`} className={linkAcao}>
                  Corrigir
                </Link>
                <FormBusiness
                  action={removerCurriculoAction}
                  rotuloBotao="Remover"
                  classeBotao={remover}
                  className="flex"
                >
                  <input type="hidden" name="resumeId" value={r.id} />
                </FormBusiness>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {vagas.length > 0 && (
        <div className={card}>
          <h2 className={subtitulo}>Vagas publicadas</h2>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0">
            {vagas.map((v) => (
              <li
                key={v.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf8f0] p-3"
              >
                <Link
                  href={`/business/vagas/${v.id}`}
                  className="min-w-0 break-words font-bold text-[#0b1f3a] underline"
                >
                  {v.titulo} · {isJobOpen(v, now) ? 'aberta' : 'encerrada'}
                </Link>
                {isJobOpen(v, now) && (
                  <FormBusiness
                    action={encerrarVagaAction}
                    rotuloBotao="Encerrar vaga"
                    classeBotao={botaoSecundario}
                    className="flex"
                  >
                    <input type="hidden" name="jobId" value={v.id} />
                  </FormBusiness>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
