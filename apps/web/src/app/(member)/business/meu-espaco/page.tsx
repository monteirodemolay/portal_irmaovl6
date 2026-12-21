import Link from '@/components/link';
import {
  ACTIVITY_ROLE_LABELS,
  AVAILABILITY_LABELS,
  BUSINESS_PAGE_KIND_LABELS,
  hasPermission,
  isActiveActivity,
  isJobOpen,
  isResumeActive,
  monthKey,
  pageCompleteness,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { areasDeVaga } from '@/lib/business/areas-vaga';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import {
  encerrarAtividadeAction,
  encerrarVagaAction,
  removerAtividadeAction,
  salvarProfissaoAction,
} from '@/modules/business/actions/business-actions';
import { ActivityForm } from '@/modules/business/components/activity-form';
import { CboInput } from '@/modules/business/components/cbo-input';
import { FormBusiness } from '@/modules/business/components/form-status';
import { JobForm } from '@/modules/business/components/job-form';
import { LogoPagina } from '@/modules/business/components/pieces';
import {
  ajuda,
  botaoSecundario,
  campo,
  card,
  etiqueta,
  linkAcao,
  linkPrimario,
  subtitulo,
  texto,
  titulo,
  vazio,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meu espaço · VL6 Business' };

const sanfona =
  'group rounded-3xl border border-[#d8c98f] bg-white [&_summary::-webkit-details-marker]:hidden';
const sanfonaTitulo =
  'flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-5 font-extrabold text-[#0b1f3a]';

/**
 * Meu espaço no Business (tela 3): profissão, atividades e páginas com
 * totais, e seções que abrem e fecham. Tudo do Irmão num lugar só.
 */
export default async function MeuEspacoBusiness() {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) {
    return <p className={vazio}>Sua função não tem acesso ao VL6 Business.</p>;
  }
  const container = createServerContainer();
  const actor = await resolverActor(session);
  if (!actor) return <p className={vazio}>Cadastro de Irmão não encontrado.</p>;
  const [snap, member] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    container.repositories.member.findById(actor.memberId),
  ]);
  const minhas = snap.activities.filter(
    (a) => a.memberId === actor.memberId && a.deletedAt === null,
  );
  const ativas = minhas.filter(isActiveActivity);
  const historico = minhas.filter((a) => a.encerrada);
  const paginaPorId = new Map(snap.pages.map((p) => [p.id, p]));
  const minhasPaginas = [
    ...new Map(
      [
        ...ativas.map((a) => (a.pageId ? paginaPorId.get(a.pageId) : undefined)),
        ...snap.pages.filter((p) => p.criadaPorMemberId === actor.memberId && p.deletedAt === null),
      ]
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => [p.id, p]),
    ).values(),
  ];
  const stats = await container.businessRepositories.stats.listByPages(
    ctx.tenantId,
    minhasPaginas.map((p) => p.id),
    monthKey(),
  );
  const statsPorPagina = new Map(stats.map((s) => [s.pageId, s]));
  const now = new Date();
  const minhasVagas = snap.jobs.filter(
    (j) => j.publicadaPorMemberId === actor.memberId && j.deletedAt === null,
  );
  const candidaturas = await container.businessRepositories.applications.listByTenant(ctx.tenantId);
  const meuCurriculo = snap.resumes.find(
    (r) => r.ownerMemberId === actor.memberId && r.tipo === 'irmao' && r.deletedAt === null,
  );
  const indicados = snap.resumes.filter(
    (r) => r.ownerMemberId === actor.memberId && r.tipo === 'indicado' && r.deletedAt === null,
  );
  const admin = hasPermission(ctx, 'member:manage');

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <Link href="/business" className="w-fit text-sm font-bold text-[#43536b] underline">
        ← VL6 Business
      </Link>
      <section>
        <h1 className={titulo}>Meu espaço no Business</h1>
        <p className={texto}>
          Sua profissão, suas atividades, vagas, currículo e indicações, num lugar só.
        </p>
      </section>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2 lg:items-start">
        <section className="min-w-0 rounded-3xl border-2 border-[#c9a44c] bg-white p-5">
          <h2 className={subtitulo}>Sua profissão</h2>
          <FormBusiness
            action={salvarProfissaoAction}
            rotuloBotao="Salvar profissão"
            className="mt-3 grid gap-3"
          >
            <CboInput
              nome="profissao"
              nomeCbo="profissaoCbo"
              label="Profissão"
              valorInicial={member?.profissao}
              codigoInicial={member?.profissaoCbo ?? null}
            />
            <fieldset className="flex flex-wrap gap-x-4">
              {(['ativo', 'aposentado', 'estudante'] as const).map((s) => (
                <label key={s} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="situacaoProfissional"
                    value={s}
                    defaultChecked={(member?.situacaoProfissional ?? 'ativo') === s}
                    className="h-5 w-5"
                  />
                  {s === 'ativo' ? 'Em atividade' : s === 'aposentado' ? 'Aposentado' : 'Estudante'}
                </label>
              ))}
            </fieldset>
            <p className={ajuda}>Sempre visível no seu perfil, mesmo sem atividade cadastrada.</p>
          </FormBusiness>
        </section>

        <section className="grid min-w-0 gap-3">
          <h2 className={subtitulo}>Minhas atividades e páginas</h2>
          {ativas.length === 0 && minhasPaginas.length === 0 && (
            <p className={vazio}>Nenhuma atividade ainda. Use “Adicionar atividade” logo abaixo.</p>
          )}
          {minhasPaginas.map((p) => {
            const s = statsPorPagina.get(p.id);
            const c = pageCompleteness(p);
            const atividade = ativas.find((a) => a.pageId === p.id);
            return (
              <div key={p.id} className={card}>
                <div className="flex min-w-0 items-center gap-3">
                  <LogoPagina page={p} tamanho={48} />
                  <div className="min-w-0">
                    <span className={etiqueta}>{BUSINESS_PAGE_KIND_LABELS[p.tipo]}</span>
                    <p className="break-words font-extrabold text-[#0b1f3a]">{p.nome}</p>
                    {atividade && (
                      <p className="text-sm text-[#5b6472]">
                        {[
                          atividade.funcao ?? atividade.ocupacao,
                          ACTIVITY_ROLE_LABELS[atividade.como],
                        ].join(' · ')}
                        {atividade.cadastradaPelaAdministracao
                          ? ' · cadastrada pela Administração'
                          : ''}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    [s?.visitas ?? 0, 'visitas no mês'],
                    [(s?.mensagens ?? 0) + (s?.whatsapp ?? 0), 'contatos'],
                    [s?.beneficios ?? 0, 'benefícios mostrados'],
                  ].map(([n, r]) => (
                    <div key={String(r)} className="rounded-2xl bg-[#f7f1de] p-2">
                      <div className="text-xl font-extrabold">{n}</div>
                      <div className="text-[11px] text-[#5b6472]">{r}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-1 text-xs text-[#5b6472]">Só totais. Nunca mostra quem visitou.</p>
                <div className="mt-3 rounded-2xl border border-[#e3c878] bg-[#fffaf0] p-3">
                  <div className="flex justify-between text-sm font-extrabold">
                    <span>Complete sua página</span>
                    <span>{c.percent}%</span>
                  </div>
                  <div className="my-2 h-2 rounded bg-[#efe6cf]">
                    <div className="h-2 rounded bg-[#c9a44c]" style={{ width: `${c.percent}%` }} />
                  </div>
                  {c.faltando.length > 0 && (
                    <p className="text-xs text-[#5b6472]">Falta: {c.faltando.join(', ')}.</p>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/business/${p.id}/editar`} className={linkPrimario}>
                    Editar página
                  </Link>
                  <Link href={`/business/${p.id}`} className={linkAcao}>
                    Ver
                  </Link>
                </div>
                {atividade && <AcoesAtividade activityId={atividade.id} />}
              </div>
            );
          })}
          {ativas
            .filter((a) => !a.pageId)
            .map((a) => (
              <div key={a.id} className={card}>
                <p className="font-extrabold text-[#0b1f3a]">{a.ocupacao}</p>
                <p className="text-sm text-[#5b6472]">
                  {ACTIVITY_ROLE_LABELS[a.como]} · por conta própria
                </p>
                <AcoesAtividade activityId={a.id} />
              </div>
            ))}
          <Link href="/business/nova-pagina" className="text-sm font-bold underline">
            Criar uma página sem vínculo de trabalho
          </Link>
        </section>
      </div>

      <details className={sanfona} open={ativas.length === 0}>
        <summary className={`${sanfonaTitulo} rounded-3xl bg-[#0b1f3a] text-white`}>
          + Adicionar atividade <span aria-hidden>▾</span>
        </summary>
        <div className="p-5">
          <ActivityForm />
        </div>
      </details>

      <details className={sanfona} id="publicar-vaga">
        <summary className={sanfonaTitulo}>
          Publicar vaga <span aria-hidden>+</span>
        </summary>
        <div className="grid gap-4 p-5">
          <JobForm
            paginas={minhasPaginas
              .filter((p) => p.tipo !== 'orgao')
              .map((p) => ({ id: p.id, nome: p.nome }))}
            areas={areasDeVaga(snap.jobs.map((j) => j.area))}
          />
          {minhasVagas.length > 0 && (
            <div className="grid gap-2">
              <h3 className="font-extrabold text-[#0b1f3a]">Minhas vagas</h3>
              {minhasVagas.map((v) => {
                const qtd = candidaturas.filter(
                  (c) => c.jobId === v.id && c.deletedAt === null,
                ).length;
                const aberta = isJobOpen(v, now);
                return (
                  <div
                    key={v.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf8f0] p-3 text-sm"
                  >
                    <Link
                      href={`/business/vagas/${v.id}`}
                      className="min-w-0 break-words font-bold underline"
                    >
                      {v.titulo} · {aberta ? 'aberta' : 'encerrada'} · {qtd} candidatura(s)
                    </Link>
                    {aberta && (
                      <FormBusiness
                        action={encerrarVagaAction}
                        rotuloBotao="Encerrar"
                        classeBotao={botaoSecundario}
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="jobId" value={v.id} />
                      </FormBusiness>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </details>

      <details className={sanfona}>
        <summary className={sanfonaTitulo}>
          Meu currículo e disponibilidade <span aria-hidden>+</span>
        </summary>
        <div className="grid gap-2 p-5 text-sm">
          {meuCurriculo ? (
            <>
              <p>
                Situação: <b>{AVAILABILITY_LABELS[meuCurriculo.disponibilidade]}</b>
                {meuCurriculo.disponibilidade !== 'nao' &&
                  (meuCurriculo.visibilidadeDisponibilidade === 'irmaos'
                    ? ' · visível a todos os Irmãos'
                    : ' · só para quem publica vagas')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/business/curriculo" className={linkPrimario}>
                  Editar currículo
                </Link>
                <Link href={`/business/curriculos/${meuCurriculo.id}`} className={linkAcao}>
                  Ver
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className={ajuda}>
                Currículo no modelo do Lattes, simplificado. Pode anexar o arquivo que você já tem.
              </p>
              <Link href="/business/curriculo" className={linkPrimario}>
                Montar meu currículo
              </Link>
            </>
          )}
        </div>
      </details>

      <details className={sanfona}>
        <summary className={sanfonaTitulo}>
          Indicar familiar ou pessoa de confiança <span aria-hidden>+</span>
        </summary>
        <div className="grid gap-3 p-5 text-sm">
          <p className={ajuda}>
            Cunhada, filhos, sobrinhos e pessoas de confiança, sem login. O contato passa por você.
            O cadastro vale 90 dias e você renova.
          </p>
          {indicados.map((r) => (
            <div
              key={r.id}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf8f0] p-3"
            >
              <span className="min-w-0 break-words">
                <b>{r.indicadoNome}</b> · {r.indicadoParentesco ?? 'indicado'} ·{' '}
                {isResumeActive(r, now)
                  ? `vale até ${r.venceEm?.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                  : 'vencido'}
              </span>
              <Link href={`/business/curriculo?id=${r.id}`} className={linkAcao}>
                Editar ou renovar
              </Link>
            </div>
          ))}
          <Link href="/business/curriculo?novo=indicado" className={linkPrimario}>
            + Indicar alguém
          </Link>
        </div>
      </details>

      {historico.length > 0 && (
        <section className={card}>
          <h2 className={subtitulo}>Histórico profissional</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {historico.map((a) => (
              <li key={a.id}>
                <b>{a.funcao ?? a.ocupacao}</b>
                {a.pageId && paginaPorId.get(a.pageId)
                  ? ` · ${paginaPorId.get(a.pageId)!.nome}`
                  : ''}
                {` · ${a.inicio ?? '?'} a ${a.fim ?? '?'}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {admin && (
        <p className="text-sm">
          <Link href="/admin/pessoas/business" className="font-bold underline">
            Administração do VL6 Business
          </Link>
        </p>
      )}
    </div>
  );
}

function AcoesAtividade({ activityId }: { activityId: string }) {
  return (
    <details className="mt-3 rounded-2xl bg-[#fbf8f0] p-3 text-sm">
      <summary className="cursor-pointer font-bold text-[#0b1f3a]">
        Mudei de trabalho ou quero remover
      </summary>
      <div className="mt-2 grid gap-3">
        <FormBusiness
          action={encerrarAtividadeAction}
          rotuloBotao="Encerrar vínculo"
          classeBotao={botaoSecundario}
          className="grid gap-2"
        >
          <input type="hidden" name="activityId" value={activityId} />
          <label className="grid gap-1 text-xs font-bold">
            Saí em (mês e ano)
            <input type="month" name="fim" className={campo} />
          </label>
          <span className={ajuda}>O vínculo encerrado vai para o seu histórico profissional.</span>
        </FormBusiness>
        <FormBusiness
          action={removerAtividadeAction}
          rotuloBotao="Remover de vez"
          classeBotao="text-sm font-bold text-[#8a1c1c] underline"
          className="grid gap-2"
        >
          <input type="hidden" name="activityId" value={activityId} />
        </FormBusiness>
      </div>
    </details>
  );
}
