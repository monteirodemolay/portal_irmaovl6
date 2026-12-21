import Link from '@/components/link';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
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
  const alvo = params.id
    ? (meus.find((r) => r.id === params.id) ?? null)
    : params.novo === 'indicado'
      ? null
      : (meus.find((r) => r.tipo === 'irmao') ?? null);
  if (params.id && !alvo) return <p className={vazio}>Currículo não encontrado.</p>;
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

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link
        href="/business/meu-espaco"
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        ← Meu espaço
      </Link>
      <section className={card}>
        <h1 className={titulo}>
          {tipo === 'indicado' ? 'Indicar familiar ou pessoa de confiança' : 'Meu currículo'}
        </h1>
        <p className={texto}>
          {tipo === 'indicado'
            ? 'A pessoa não tem login. Quem se interessar fala com você.'
            : 'Modelo do Lattes, simplificado. Preencha o que tiver; seções vazias não aparecem.'}
        </p>
      </section>
      <ResumeEditor resume={editavel} tipo={tipo} />
    </div>
  );
}
