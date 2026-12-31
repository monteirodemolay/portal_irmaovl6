import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  ACTIVITY_ROLE_LABELS,
  AVAILABILITY_LABELS,
  canSeeAvailability,
  hasPermission,
  isActiveActivity,
  isResumeActive,
} from '@vl6/domain';
import { EDUCATION_LEVEL_LABELS } from '@vl6/shared';
import { carregarCurriculoCompleto } from '@/lib/business/curriculo-completo';
import { paginaDaEmpresa } from '@/lib/membership/curriculo-unico';
import {
  mesAnoPorExtenso,
  ordenarFormacoes,
  paraMesAno,
  periodoPorExtenso,
} from '@/lib/membership/periodo-do-curriculo';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot, getIrmaosResumo } from '@/lib/business/snapshot';
import { denunciarAction } from '@/modules/business/actions/business-actions';
import { FormBusiness } from '@/modules/business/components/form-status';
import { Iniciais } from '@/modules/business/components/pieces';
import {
  campo,
  card,
  etiqueta,
  linkAcao,
  linkPrimario,
  subtitulo,
} from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Currículo · VL6 Business' };

export default async function CurriculoPage({ params }: { params: Promise<{ resumeId: string }> }) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) notFound();
  const { resumeId } = await params;
  const [snap, irmaos, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    getIrmaosResumo(ctx.tenantId),
    resolverActor(session),
  ]);
  const r = snap.resumes.find((x) => x.id === resumeId);
  const admin = hasPermission(ctx, 'member:manage');
  const meu = r?.ownerMemberId === actor?.memberId;
  if (!r || (!isResumeActive(r, new Date()) && !meu && !admin)) notFound();
  const dono = irmaos.find((i) => i.id === r.ownerMemberId);
  const nome = r.tipo === 'indicado' ? (r.indicadoNome ?? 'Indicado') : (dono?.nome ?? 'Irmão');
  const publicaVagas = snap.jobs.some((j) => j.publicadaPorMemberId === actor?.memberId);
  const paginas = new Map(snap.pages.map((p) => [p.id, p]));
  // Currículo do Irmão usa o cadastro do perfil; o do indicado é só dele.
  const p =
    r.tipo === 'irmao'
      ? await carregarCurriculoCompleto({
          authContext: ctx,
          memberId: r.ownerMemberId,
          resume: r,
          proprio: meu,
        })
      : null;
  const empregos = p ? ordenarFormacoes(p.historicoProfissional) : [];
  const jaMostradas = new Set(
    empregos
      .filter((e) => e.atual)
      .map((e) => paginaDaEmpresa(snap.pages, e.empresa, e.pageId)?.id),
  );
  const resumo = p ? p.resumoProfissional : r.resumo;
  const aptidoes = p ? p.competencias : r.aptidoes;
  const lattes = p ? p.lattes : r.lattesUrl;
  const atividades =
    r.tipo === 'irmao'
      ? snap.activities.filter(
          (a) =>
            a.memberId === r.ownerMemberId &&
            a.deletedAt === null &&
            !(isActiveActivity(a) && a.pageId && jaMostradas.has(a.pageId)),
        )
      : [];

  const Secao = ({ t, children }: { t: string; children: React.ReactNode }) => (
    <section className={card}>
      <h2 className={subtitulo}>{t}</h2>
      <div className="mt-2 grid gap-2 text-sm">{children}</div>
    </section>
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link
        href="/business?aba=curriculos"
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        ← Currículos
      </Link>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <aside className="grid min-w-0 gap-3 rounded-3xl bg-[#0b1f3a] p-5 text-center text-white">
          <div className="mx-auto">
            <Iniciais
              nome={nome}
              fotoUrl={r.tipo === 'irmao' ? dono?.fotoUrl : null}
              tamanho={104}
            />
          </div>
          <h1 className="font-display break-words text-2xl font-bold">
            {r.tipo === 'irmao' ? `Ir. ${nome}` : nome}
          </h1>
          <p className="text-sm text-[#d9e0ec]">{r.titulo ?? dono?.profissao ?? ''}</p>
          {r.tipo === 'indicado' && (
            <p className="rounded-2xl bg-white/10 p-3 text-sm">
              {r.indicadoParentesco ?? 'Indicado'} do Ir. {dono?.nome}. O contato passa pelo Irmão.
            </p>
          )}
          {canSeeAvailability(r, publicaVagas || meu) && (
            <span className={`${etiqueta} mx-auto`}>{AVAILABILITY_LABELS[r.disponibilidade]}</span>
          )}
          {aptidoes.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {aptidoes.map((a) => (
                <span key={a} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">
                  {a}
                </span>
              ))}
            </div>
          )}
          {dono && (
            <Link
              href={`/irmaos/${dono.id}`}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#c9a44c] px-4 text-sm font-extrabold text-[#0b1f3a]"
            >
              {r.tipo === 'indicado' ? 'Falar com o Irmão' : 'Ver perfil do Irmão'}
            </Link>
          )}
          {r.arquivoUrl && (
            <a
              href={`/api/business/curriculos/${r.id}/arquivo`}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#f3d98b]"
            >
              Abrir currículo em arquivo
            </a>
          )}
          {lattes && (
            <a
              href={lattes}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-[#f3d98b] underline"
            >
              Currículo Lattes
            </a>
          )}
          {(meu || admin) && (
            <Link
              href={`/business/curriculo${meu && r.tipo === 'irmao' ? '' : `?id=${r.id}`}`}
              className={linkAcao.replace('text-[#0b1f3a]', 'text-[#f3d98b]')}
            >
              {meu ? 'Editar' : 'Corrigir (Administração)'}
            </Link>
          )}
        </aside>

        <div className="grid min-w-0 gap-4">
          {resumo && (
            <Secao t="Resumo">
              <p className="whitespace-pre-line leading-relaxed">{resumo}</p>
            </Secao>
          )}
          {(atividades.length > 0 || empregos.length > 0 || (!p && r.atuacao.length > 0)) && (
            <Secao t="Atuação profissional">
              {atividades.map((a) => (
                <p key={a.id} className="border-l-2 border-[#c9a44c] pl-3">
                  <b>
                    {a.pageId && paginas.get(a.pageId) ? (
                      <Link className="underline" href={`/business/${a.pageId}`}>
                        {paginas.get(a.pageId)!.nome}
                      </Link>
                    ) : (
                      a.ocupacao
                    )}
                  </b>
                  {' · '}
                  {a.funcao ?? a.ocupacao} · {ACTIVITY_ROLE_LABELS[a.como]}
                  <span className="block text-xs text-[#5b6472]">
                    {a.inicio ?? ''}
                    {isActiveActivity(a) ? ' até hoje' : a.fim ? ` a ${a.fim}` : ''}
                  </span>
                </p>
              ))}
              {empregos.map((x) => {
                const pagina = paginaDaEmpresa(snap.pages, x.empresa, x.pageId);
                return (
                  <p key={x.id} className="border-l-2 border-[#e7dfca] pl-3">
                    <b>
                      {pagina ? (
                        <Link className="underline" href={`/business/${pagina.id}`}>
                          {x.empresa}
                        </Link>
                      ) : (
                        x.empresa
                      )}
                    </b>
                    {x.cargo ? ` · ${x.cargo}` : ''}
                    <span className="block text-xs text-[#5b6472]">
                      {periodoPorExtenso(
                        paraMesAno(x.dataInicio, x.inicioSemMes),
                        paraMesAno(x.dataFim, x.fimSemMes),
                        x.atual,
                        'atual',
                      )}
                    </span>
                    {x.descricao && (
                      <span className="block whitespace-pre-line text-[#43536b]">
                        {x.descricao}
                      </span>
                    )}
                  </p>
                );
              })}
              {(p ? [] : r.atuacao).map((x) => (
                <p key={x.id} className="border-l-2 border-[#e7dfca] pl-3">
                  <b>{x.organizacao}</b> · {x.cargo}
                  <span className="block text-xs text-[#5b6472]">
                    {[x.inicio, x.fim ?? 'até hoje'].filter(Boolean).join(' a ')}
                  </span>
                  {x.descricao && <span className="block text-[#43536b]">{x.descricao}</span>}
                </p>
              ))}
            </Secao>
          )}
          {p && p.formacaoAcademica.length > 0 && (
            <Secao t="Formações">
              {ordenarFormacoes(p.formacaoAcademica).map((f) => (
                <p key={f.id}>
                  <b>{f.curso || f.instituicao}</b>
                  <span className="block text-[#43536b]">
                    {[
                      f.curso ? f.instituicao : null,
                      f.nivel ? EDUCATION_LEVEL_LABELS[f.nivel] : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <span className="block text-xs text-[#5b6472]">
                    {periodoPorExtenso(
                      paraMesAno(f.dataInicio, f.inicioSemMes),
                      paraMesAno(f.dataFim, f.fimSemMes),
                      f.atual,
                    )}
                  </span>
                  {f.descricao && (
                    <span className="block whitespace-pre-line text-[#43536b]">{f.descricao}</span>
                  )}
                </p>
              ))}
            </Secao>
          )}
          {p && p.certificados.length > 0 && (
            <Secao t="Licenças e certificados">
              {p.certificados.map((c) => (
                <p key={c.id}>
                  <b>{c.nome}</b>
                  <span className="block text-xs text-[#5b6472]">
                    {[
                      c.organizacao,
                      c.cargaHoraria,
                      mesAnoPorExtenso(paraMesAno(c.dataEmissao, c.emissaoSemMes)),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {c.credencialUrl && (
                    <a
                      href={c.credencialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold underline"
                    >
                      Ver credencial
                    </a>
                  )}
                </p>
              ))}
            </Secao>
          )}
          {!p && r.formacao.length > 0 && (
            <Secao t="Formação acadêmica">
              {r.formacao.map((f) => (
                <p key={f.id}>
                  <b>
                    {f.nivel ? `${f.nivel} em ` : ''}
                    {f.curso}
                  </b>
                  <span className="block text-xs text-[#5b6472]">
                    {[f.instituicao, f.ano].filter(Boolean).join(' · ')}
                  </span>
                </p>
              ))}
            </Secao>
          )}
          {!p && r.complementar.length > 0 && (
            <Secao t="Formação complementar">
              {r.complementar.map((f) => (
                <p key={f.id}>
                  {[f.curso, f.instituicao, f.cargaHoraria, f.ano].filter(Boolean).join(' · ')}
                </p>
              ))}
            </Secao>
          )}
          {r.idiomas.length > 0 && (
            <Secao t="Idiomas">
              {r.idiomas.map((i) => (
                <p key={i.id}>
                  <b>{i.idioma}</b> · {i.nivel}
                </p>
              ))}
            </Secao>
          )}
          {r.areas.length > 0 && (
            <Secao t="Áreas de atuação">
              <div className="flex flex-wrap gap-1.5">
                {r.areas.map((a) => (
                  <span key={a} className={etiqueta}>
                    {a}
                  </span>
                ))}
              </div>
            </Secao>
          )}
          {r.producoes.length > 0 && (
            <Secao t="Produções e eventos">
              {r.producoes.map((p) => (
                <p key={p.id}>
                  {p.descricao}
                  {p.ano ? ` · ${p.ano}` : ''}
                </p>
              ))}
            </Secao>
          )}
          {(r.infoAdicionais || r.areasInteresse || r.cidadesInteresse) && (
            <Secao t="Informações adicionais">
              {r.infoAdicionais && <p>{r.infoAdicionais}</p>}
              {r.areasInteresse && <p>Interesse: {r.areasInteresse}</p>}
              {r.cidadesInteresse && <p>Cidades: {r.cidadesInteresse}</p>}
              {r.modalidadeInteresse && <p>Modalidade: {r.modalidadeInteresse}</p>}
            </Secao>
          )}
          {!meu && (
            <details className="rounded-3xl border border-[#e7dfca] bg-white p-4">
              <summary className="cursor-pointer text-sm font-bold text-[#8a1c1c]">
                Denunciar
              </summary>
              <FormBusiness
                action={denunciarAction}
                rotuloBotao="Enviar à Administração"
                className="mt-3 grid gap-2"
              >
                <input type="hidden" name="alvoTipo" value="curriculo" />
                <input type="hidden" name="alvoId" value={r.id} />
                <textarea name="motivo" required minLength={5} className={`${campo} min-h-24`} />
              </FormBusiness>
            </details>
          )}
          {meu && (
            <Link href="/business/meu-espaco" className={linkPrimario}>
              Voltar ao meu espaço
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
