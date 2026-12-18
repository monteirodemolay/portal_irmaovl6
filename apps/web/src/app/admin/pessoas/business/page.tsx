import Link from 'next/link';
import { TERMINAL_MEMBER_SITUATION_STATUSES } from '@vl6/shared';
import {
  BUSINESS_PAGE_KIND_LABELS,
  isActiveActivity,
  isJobOpen,
  isResumeActive,
  mergeCategories,
  monthKey,
  newestPages,
  normalizeText,
  pickRandomPage,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { getBusinessSnapshot, getIrmaosResumo } from '@/lib/business/snapshot';
import {
  adminPaginaAction,
  ligarProfissaoCboAction,
  resolverDenunciaAction,
  unirCategoriaAction,
} from '@/modules/business/actions/business-actions';
import { ActivityForm } from '@/modules/business/components/activity-form';
import { CboInput } from '@/modules/business/components/cbo-input';
import { FormBusiness } from '@/modules/business/components/form-status';
import {
  botaoSecundario,
  campo,
  card,
  etiqueta,
  rotulo,
  subtitulo,
  texto,
  titulo,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'VL6 Business · Administração' };

/**
 * Administração do VL6 Business (tela 6). Sem fila de aprovação: supervisão
 * depois, denúncias, categorias parecidas, profissões em "Outra", situação
 * terminal, indicados vencidos, mutirão de cadastro e texto da semana.
 * Totais sempre agregados, nunca quem visitou.
 */
export default async function AdminBusinessPage() {
  const session = await requirePagePermission('member:manage');
  const ctx = session.authContext;
  const container = createServerContainer();
  const [snap, irmaos, reports, stats] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    getIrmaosResumo(ctx.tenantId),
    container.businessRepositories.reports.listByTenant(ctx.tenantId),
    container.businessRepositories.stats.totalsByMonth(ctx.tenantId, monthKey()),
  ]);
  const now = new Date();
  const vivas = snap.pages.filter((p) => p.deletedAt === null);
  const fora = snap.pages.filter((p) => p.deletedAt !== null);
  const porTipo = new Map<string, number>();
  for (const p of vivas) porTipo.set(p.tipo, (porTipo.get(p.tipo) ?? 0) + 1);
  const curriculos = snap.resumes.filter((r) => isResumeActive(r, now));
  const vencidos = snap.resumes.filter(
    (r) => r.deletedAt === null && r.tipo === 'indicado' && !isResumeActive(r, now),
  );
  const vagas = snap.jobs.filter((j) => isJobOpen(j, now));
  const totalBeneficios = stats.reduce((s, x) => s + x.beneficios, 0);
  const totalVisitas = stats.reduce((s, x) => s + x.visitas, 0);
  const pendentes = reports.filter((r) => r.resolvidaEm === null && r.deletedAt === null);
  const nomePagina = new Map(snap.pages.map((p) => [p.id, p.nome]));
  const porId = new Map(irmaos.map((i) => [i.id, i]));
  const semCbo = irmaos.filter((i) => i.profissao && !i.profissaoCbo);
  const terminal = new Set<string>(TERMINAL_MEMBER_SITUATION_STATUSES);
  const situacaoTerminal = snap.activities
    .filter((a) => isActiveActivity(a) && terminal.has(porId.get(a.memberId)?.situacao ?? ''))
    .map((a) => ({ a, irmao: porId.get(a.memberId)! }));
  const categorias = mergeCategories(
    snap.categories.filter((c) => c.deletedAt === null).map((c) => c.nome),
  );
  const usadas = [...new Set(vivas.map((p) => p.categoria).filter((c): c is string => Boolean(c)))];
  const parecidas: Array<[string, string]> = [];
  for (let i = 0; i < usadas.length; i++)
    for (let j = i + 1; j < usadas.length; j++) {
      const a = normalizeText(usadas[i]);
      const b = normalizeText(usadas[j]);
      if (a.slice(0, 6) === b.slice(0, 6) || a.includes(b) || b.includes(a))
        parecidas.push([usadas[i]!, usadas[j]!]);
    }
  const recentes = [
    ...snap.pages.map((p) => ({
      quando: p.updatedAt,
      texto: `${p.atualizadaPorNome ?? 'Alguém'} ${p.createdAt.getTime() === p.updatedAt.getTime() ? 'criou' : 'atualizou'} a página ${p.nome}`,
      href: `/business/${p.id}`,
    })),
    ...snap.jobs.map((j) => ({
      quando: j.createdAt,
      texto: `${porId.get(j.publicadaPorMemberId)?.nome ?? 'Irmão'} publicou a vaga ${j.titulo}`,
      href: `/business/vagas/${j.id}`,
    })),
    ...snap.activities
      .filter((a) => a.encerrada)
      .map((a) => ({
        quando: a.updatedAt,
        texto: `${porId.get(a.memberId)?.nome ?? 'Irmão'} registrou Mudei de trabalho`,
        href: '/business',
      })),
    ...snap.resumes
      .filter((r) => r.tipo === 'indicado')
      .map((r) => ({
        quando: r.createdAt,
        texto: `${porId.get(r.ownerMemberId)?.nome ?? 'Irmão'} indicou ${r.indicadoNome}`,
        href: `/business/curriculos/${r.id}`,
      })),
  ]
    .sort((a, b) => b.quando.getTime() - a.quando.getTime())
    .slice(0, 10);
  const novos = newestPages(snap.pages, now, 7, 5);
  const sorteada = pickRandomPage(vivas);
  const textoSemana = [
    'Meus Irmãos, conheçam o VL6 Business.',
    novos.length ? `Novos nesta semana: ${novos.map((p) => p.nome).join(', ')}.` : null,
    sorteada
      ? `Conheça também: ${sorteada.nome}${sorteada.linhaFornecimento ? ` (${sorteada.linhaFornecimento})` : ''}.`
      : null,
    vagas.length ? `${vagas.length} vaga(s) aberta(s).` : null,
    'Entrem pelo Portal do Irmão para ver o benefício: portal.vl6.com.br/business',
  ]
    .filter(Boolean)
    .join('\n');

  const stat = (rotuloStat: string, valor: number, sub: string) => (
    <div className={card}>
      <p className="text-xs text-[#5b6472]">{rotuloStat}</p>
      <p className="font-display text-3xl font-bold text-[#0b1f3a]">{valor}</p>
      <p className="text-xs">{sub}</p>
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section>
        <h1 className={titulo}>Administração do VL6 Business</h1>
        <p className={texto}>
          Sem fila de aprovação: os Irmãos cadastram e editam direto. A Administração supervisiona
          depois.
        </p>
      </section>

      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {stat(
          'Páginas ativas',
          vivas.length,
          [...porTipo].map(([t, n]) => `${n} ${BUSINESS_PAGE_KIND_LABELS_SAFE(t)}`).join(' · ') ||
            'nenhuma ainda',
        )}
        {stat(
          'Currículos',
          curriculos.length,
          `${curriculos.filter((r) => r.disponibilidade === 'disponivel').length} disponíveis · ${curriculos.filter((r) => r.tipo === 'indicado').length} indicados`,
        )}
        {stat('Vagas abertas', vagas.length, `${snap.jobs.length} publicadas no total`)}
        {stat(
          'Benefícios mostrados (mês)',
          totalBeneficios,
          `${totalVisitas} visitas. Só totais, nunca quem.`,
        )}
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <section className={card}>
          <h2 className={subtitulo}>Pede atenção</h2>
          <div className="mt-3 grid gap-3 text-sm">
            {pendentes.length === 0 &&
              situacaoTerminal.length === 0 &&
              vencidos.length === 0 &&
              parecidas.length === 0 &&
              semCbo.length === 0 && <p>Nada pendente.</p>}
            {pendentes.map((r) => (
              <div key={r.id} className="rounded-2xl bg-[#fdf3f1] p-3">
                <span className={etiqueta}>Denúncia</span>{' '}
                <Link
                  className="font-bold underline"
                  href={
                    r.alvoTipo === 'pagina'
                      ? `/business/${r.alvoId}`
                      : r.alvoTipo === 'vaga'
                        ? `/business/vagas/${r.alvoId}`
                        : `/business/curriculos/${r.alvoId}`
                  }
                >
                  {r.alvoTipo === 'pagina' ? (nomePagina.get(r.alvoId) ?? 'página') : r.alvoTipo}
                </Link>
                <p className="mt-1">{r.motivo}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <FormBusiness
                    action={resolverDenunciaAction}
                    rotuloBotao="Marcar resolvida"
                    classeBotao={botaoSecundario}
                    className="flex"
                  >
                    <input type="hidden" name="reportId" value={r.id} />
                  </FormBusiness>
                  {r.alvoTipo === 'pagina' && (
                    <FormBusiness
                      action={adminPaginaAction}
                      rotuloBotao="Retirar página do ar"
                      classeBotao={botaoSecundario}
                      className="flex"
                    >
                      <input type="hidden" name="pageId" value={r.alvoId} />
                      <input type="hidden" name="acao" value="remover" />
                    </FormBusiness>
                  )}
                </div>
              </div>
            ))}
            {situacaoTerminal.map(({ a, irmao }) => (
              <p key={a.id}>
                <span className={etiqueta}>Situação</span> Ir. {irmao.nome} (
                {irmao.situacao === 'falecido' ? 'In Memoriam' : irmao.situacao}) ainda tem
                atividade em{' '}
                {a.pageId ? (
                  <Link className="underline" href={`/business/${a.pageId}`}>
                    {nomePagina.get(a.pageId)}
                  </Link>
                ) : (
                  a.ocupacao
                )}
                . Páginas ficam ativas; atualize o cadastro.
              </p>
            ))}
            {vencidos.map((r) => (
              <p key={r.id}>
                <span className={etiqueta}>Vencido</span> Indicado {r.indicadoNome} do Ir.{' '}
                {porId.get(r.ownerMemberId)?.nome}: passou de 90 dias. Avise o Irmão para renovar.
              </p>
            ))}
            {parecidas.length > 0 && (
              <div className="rounded-2xl bg-[#fbf8f0] p-3">
                <span className={etiqueta}>Categorias</span> Parecidas:{' '}
                {parecidas.map(([a, b]) => `"${a}" e "${b}"`).join('; ')}.
              </div>
            )}
            <FormBusiness
              action={unirCategoriaAction}
              rotuloBotao="Unir categorias"
              classeBotao={botaoSecundario}
              className="grid gap-2 sm:grid-cols-2"
            >
              <label className={rotulo}>
                Trocar
                <select name="de" className={campo}>
                  {usadas.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className={rotulo}>
                Por
                <select name="para" className={campo}>
                  {categorias.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </FormBusiness>
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Atividade recente</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {recentes.length === 0 && <li>Nada ainda.</li>}
            {recentes.map((r, i) => (
              <li key={i}>
                <Link className="underline" href={r.href}>
                  {r.texto}
                </Link>
                <span className="text-xs text-[#5b6472]">
                  {' '}
                  · {r.quando.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {semCbo.length > 0 && (
        <section className={card}>
          <h2 className={subtitulo}>Profissões em “Outra” ({semCbo.length})</h2>
          <p className="text-sm text-[#5b6472]">
            Ligue o texto escrito pelo Irmão a uma ocupação da CBO. O texto dele continua como está.
          </p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {semCbo.slice(0, 12).map((i) => (
              <FormBusiness
                key={i.id}
                action={ligarProfissaoCboAction}
                rotuloBotao="Ligar"
                classeBotao={botaoSecundario}
                className="grid gap-2 rounded-2xl bg-[#fbf8f0] p-3"
              >
                <input type="hidden" name="memberId" value={i.id} />
                <p className="text-sm">
                  <b>{i.nome}</b>: “{i.profissao}”
                </p>
                <CboInput
                  nome="profissaoTexto"
                  nomeCbo="profissaoCbo"
                  label="Ocupação na CBO"
                  valorInicial={i.profissao}
                />
              </FormBusiness>
            ))}
          </div>
        </section>
      )}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <section className={card}>
          <h2 className={subtitulo}>Cadastrar pelo Irmão (mutirão)</h2>
          <div className="mt-3">
            <ActivityForm irmaos={irmaos.map((i) => ({ id: i.id, nome: i.nome }))} />
          </div>
        </section>
        <section className={card}>
          <h2 className={subtitulo}>Texto da semana para o grupo</h2>
          <textarea
            readOnly
            defaultValue={textoSemana}
            className={`${campo} mt-3 min-h-40`}
            aria-label="Texto da semana"
          />
          <p className="mt-2 text-xs text-[#5b6472]">
            Empresa citada é sorteada, nunca escolhida. Recarregue a página para outro sorteio.
          </p>
        </section>
      </div>

      <section className={card}>
        <h2 className={subtitulo}>
          Páginas ({vivas.length} no ar, {fora.length} retiradas)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {[...vivas, ...fora].map((p) => (
            <li
              key={p.id}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbf8f0] p-2"
            >
              <span className="min-w-0 break-words">
                <Link className="font-bold underline" href={`/business/${p.id}`}>
                  {p.nome}
                </Link>{' '}
                · {BUSINESS_PAGE_KIND_LABELS_SAFE(p.tipo)}
                {p.deletedAt ? ' · retirada' : ''}
              </span>
              <FormBusiness
                action={adminPaginaAction}
                rotuloBotao={p.deletedAt ? 'Devolver ao ar' : 'Retirar do ar'}
                classeBotao="text-sm font-bold underline"
                className="flex"
              >
                <input type="hidden" name="pageId" value={p.id} />
                <input type="hidden" name="acao" value={p.deletedAt ? 'devolver' : 'remover'} />
              </FormBusiness>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function BUSINESS_PAGE_KIND_LABELS_SAFE(tipo: string): string {
  return (BUSINESS_PAGE_KIND_LABELS as Record<string, string>)[tipo] ?? tipo;
}
