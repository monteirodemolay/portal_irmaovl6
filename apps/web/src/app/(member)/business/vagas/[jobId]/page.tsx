import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  JOB_MODE_LABELS,
  JOB_TYPE_LABELS,
  hasPermission,
  isJobOpen,
  isResumeActive,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot, getIrmaosResumo } from '@/lib/business/snapshot';
import { candidatarAction, denunciarAction } from '@/modules/business/actions/business-actions';
import { FormBusiness } from '@/modules/business/components/form-status';
import { whatsappHref } from '@/modules/business/components/pieces';
import {
  botaoSecundario,
  campo,
  card,
  etiqueta,
  rotulo,
  subtitulo,
  titulo,
  vazio,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vaga · VL6 Business' };

export default async function VagaPage({ params }: { params: Promise<{ jobId: string }> }) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) notFound();
  const { jobId } = await params;
  const [snap, irmaos, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    getIrmaosResumo(ctx.tenantId),
    resolverActor(session),
  ]);
  const v = snap.jobs.find((j) => j.id === jobId && j.deletedAt === null);
  if (!v) notFound();
  const now = new Date();
  const aberta = isJobOpen(v, now);
  const autor = irmaos.find((i) => i.id === v.publicadaPorMemberId);
  const ehAutor = v.publicadaPorMemberId === actor?.memberId || hasPermission(ctx, 'member:manage');
  const meusCurriculos = snap.resumes.filter(
    (r) =>
      r.ownerMemberId === actor?.memberId &&
      isResumeActive(r, now) &&
      (r.tipo === 'irmao' || v.aceitaIndicados),
  );
  const candidaturas = ehAutor
    ? (
        await createServerContainer().businessRepositories.applications.listByTenant(ctx.tenantId)
      ).filter((a) => a.jobId === v.id && a.deletedAt === null)
    : [];
  const zap = whatsappHref(v.candidaturaWhatsapp, `Olá! Vi a vaga "${v.titulo}" no VL6 Business.`);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link href="/business?aba=vagas" className="w-fit text-sm font-bold text-[#43536b] underline">
        ← Vagas
      </Link>
      <section className={card}>
        <div className="flex flex-wrap gap-2">
          <span className={etiqueta}>{JOB_TYPE_LABELS[v.tipoVaga]}</span>
          <span className={etiqueta}>{JOB_MODE_LABELS[v.modalidade]}</span>
          {!aberta && (
            <span className="rounded-full bg-[#fdecea] px-2.5 py-0.5 text-xs font-extrabold text-[#8a1c1c]">
              Encerrada
            </span>
          )}
        </div>
        <h1 className={`${titulo} mt-2`}>{v.titulo}</h1>
        <p className="text-sm text-[#43536b]">
          {v.pageId ? (
            <Link className="font-bold underline" href={`/business/${v.pageId}`}>
              {v.empresaNome}
            </Link>
          ) : (
            v.empresaNome
          )}
          {v.cidade ? ` · ${v.cidade}${v.uf ? `/${v.uf}` : ''}` : ''}
          {v.area ? ` · ${v.area}` : ''}
        </p>
        <p className="mt-1 text-sm">
          Inscrições até{' '}
          <b>{v.prazo.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</b>
          {v.faixaSalarial ? ` · ${v.faixaSalarial}` : ''}
        </p>
        <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed">{v.descricao}</p>
        {v.requisitos && (
          <>
            <h2 className={`${subtitulo} mt-4`}>Requisitos</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed">{v.requisitos}</p>
          </>
        )}
        <p className="mt-4 text-xs text-[#5b6472]">
          Publicada pelo Ir. {autor?.nome ?? 'da Loja'}
          {v.aceitaIndicados ? ' · aceita indicados dos Irmãos' : ''}
        </p>
      </section>

      {aberta && (
        <section className={card}>
          <h2 className={subtitulo}>Como se candidatar</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {v.candidaturaLink && (
              <a
                className={botaoSecundario}
                href={v.candidaturaLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Site da vaga
              </a>
            )}
            {v.candidaturaEmail && (
              <a
                className={botaoSecundario}
                href={`mailto:${v.candidaturaEmail}?subject=${encodeURIComponent(v.titulo)}`}
              >
                E-mail
              </a>
            )}
            {zap && (
              <a className={botaoSecundario} href={zap} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            )}
          </div>
          {v.candidaturaOutro && <p className="mt-2 text-sm">{v.candidaturaOutro}</p>}
          {v.candidaturaPortal &&
            (meusCurriculos.length === 0 ? (
              <p className={vazio}>
                Para se candidatar pelo Portal,{' '}
                <Link className="font-bold underline" href="/business/curriculo">
                  monte seu currículo
                </Link>
                {v.aceitaIndicados ? ' ou indique alguém.' : '.'}
              </p>
            ) : (
              <FormBusiness
                action={candidatarAction}
                rotuloBotao="Enviar candidatura pelo Portal"
                className="mt-4 grid gap-2"
              >
                <input type="hidden" name="jobId" value={v.id} />
                <label className={rotulo}>
                  Currículo
                  <select name="resumeId" className={campo}>
                    {meusCurriculos.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.tipo === 'irmao' ? 'Meu currículo' : `Indicado: ${r.indicadoNome}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={rotulo}>
                  Mensagem (opcional)
                  <textarea name="mensagem" className={`${campo} min-h-20`} />
                </label>
              </FormBusiness>
            ))}
        </section>
      )}

      {ehAutor && (
        <section className={card}>
          <h2 className={subtitulo}>Candidaturas pelo Portal ({candidaturas.length})</h2>
          <ul className="mt-2 grid gap-2 text-sm">
            {candidaturas.map((c) => {
              const r = snap.resumes.find((x) => x.id === c.resumeId);
              const irmao = irmaos.find((i) => i.id === c.memberId);
              const nome =
                r?.tipo === 'indicado'
                  ? `${r.indicadoNome} (indicado do Ir. ${irmao?.nome})`
                  : `Ir. ${irmao?.nome ?? ''}`;
              return (
                <li key={c.id} className="rounded-2xl bg-[#fbf8f0] p-3">
                  <Link href={`/business/curriculos/${c.resumeId}`} className="font-bold underline">
                    {nome}
                  </Link>
                  {c.mensagem && <span className="block text-[#43536b]">{c.mensagem}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <details className="rounded-3xl border border-[#e7dfca] bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#8a1c1c]">
          Denunciar esta vaga
        </summary>
        <FormBusiness
          action={denunciarAction}
          rotuloBotao="Enviar à Administração"
          className="mt-3 grid gap-2"
        >
          <input type="hidden" name="alvoTipo" value="vaga" />
          <input type="hidden" name="alvoId" value={v.id} />
          <textarea name="motivo" required minLength={5} className={`${campo} min-h-24`} />
        </FormBusiness>
      </details>
    </div>
  );
}
