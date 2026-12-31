import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { mostraPerfilPorPadrao } from '@/lib/membership/curriculo-unico';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { ResumoDoPerfil } from '@/modules/business/components/resumo-do-perfil';
import { carregarCurriculoCompleto } from '@/lib/business/curriculo-completo';
import { ResumeEditor } from '@/modules/business/components/resume-editor';
import { card, texto, titulo, vazio } from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Currículo · VL6 Business' };

export default async function CurriculoEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; novo?: string }>;
}) {
  const session = await requireSession();
  const actor = await resolverActor(session);
  if (!actor) return <p className={vazio}>Cadastro de Irmão não encontrado.</p>;
  const params = await searchParams;
  const snap = await getBusinessSnapshot(session.authContext.tenantId);
  const meus = snap.resumes.filter(
    (r) => r.ownerMemberId === actor.memberId && r.deletedAt === null,
  );
  // A Administração corrige o currículo de qualquer Irmão, sem aprovar nada antes.
  const admin = hasPermission(session.authContext, 'member:manage');
  const alvo = params.id
    ? ((admin ? snap.resumes.filter((r) => r.deletedAt === null) : meus).find(
        (r) => r.id === params.id,
      ) ?? null)
    : params.novo === 'indicado'
      ? null
      : (meus.find((r) => r.tipo === 'irmao') ?? null);
  if (params.id && !alvo) return <p className={vazio}>Currículo não encontrado.</p>;
  const donoId = alvo?.ownerMemberId ?? actor.memberId;
  const correcao = donoId !== actor.memberId;
  const dono = correcao ? await createServerContainer().repositories.member.findById(donoId) : null;
  const tipo = alvo?.tipo ?? (params.novo === 'indicado' ? 'indicado' : 'irmao');
  const editavel = alvo
    ? (({
        createdAt: _c,
        updatedAt: _u,
        deletedAt: _d,
        venceEm: _v,
        autorizacaoConfirmadaEm: _a,
        ...r
      }) => r)(alvo)
    : null;

  const doPerfil =
    tipo === 'irmao'
      ? await carregarCurriculoCompleto({
          authContext: session.authContext,
          memberId: donoId,
          resume: alvo,
          proprio: !correcao || hasPermission(session.authContext, 'memberCentral:manage'),
        })
      : null;

  const settings =
    tipo === 'irmao'
      ? await createServerContainer()
          .repositories.publicationSettings.findByMemberId(session.authContext.tenantId, donoId)
          .catch(() => null)
      : null;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link
        href={correcao ? `/admin/pessoas/business/${donoId}` : '/business/meu-espaco'}
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        {correcao ? '← VL6 Business do Irmão' : '← Meu espaço'}
      </Link>
      <section className={card}>
        <h1 className={titulo}>
          {correcao
            ? tipo === 'indicado'
              ? `Indicado do Ir. ${dono?.nomeCompleto ?? ''}`
              : `Currículo do Ir. ${dono?.nomeCompleto ?? ''}`
            : tipo === 'indicado'
              ? 'Indicar familiar ou pessoa de confiança'
              : 'Meu currículo'}
        </h1>
        <p className={texto}>
          {correcao
            ? 'Correção pela Administração. O Irmão recebe um aviso e a alteração fica na Auditoria.'
            : tipo === 'indicado'
              ? 'A pessoa não tem login. Quem se interessar fala com você.'
              : 'Formações, certificados e empregos vêm do seu perfil, sem digitar de novo. Aqui ficam só a disponibilidade, os idiomas e o que é próprio do currículo.'}
        </p>
      </section>
      <ResumeEditor
        resume={editavel}
        tipo={tipo}
        correcao={correcao}
        doPerfil={doPerfil ? <ResumoDoPerfil dados={doPerfil} /> : null}
        mostraPerfil={mostraPerfilPorPadrao(alvo, settings?.blocks.profissional ?? false)}
      />
    </div>
  );
}
