import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { isMestreInstalado } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { EDITAR_PERFIL_PATH } from '@/lib/membership/portal-paths';
import { saveMyPublicBiographyAction } from '@/modules/public-biography/actions/public-biography-actions';
import { PublicBiographyEditor } from '@/modules/public-biography/components/public-biography-editor';
import { editorValues } from '@/modules/public-biography/lib/editor-data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Biografia pública · Portal do Irmão' };

/**
 * Biografia pública do Mestre Instalado (Luís, 20/12/2026): o próprio
 * Irmão escreve, escolhe o que fica à mostra e publica sozinho. É o
 * pop-up dele na Galeria de Ex-Veneráveis e em Gestões, no site.
 */
export default async function BiografiaPublicaPage() {
  const session = await requireSession();
  const c = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const member =
    (await c.repositories.member.findByUserId(tenantId, session.user.id).catch(() => null)) ??
    (await c.repositories.member.findByUserId(tenantId, session.authContext.uid).catch(() => null));
  const mestre = member
    ? await isMestreInstalado(c.repositories.memberTitle, tenantId, member.id).catch(() => false)
    : false;
  const bio =
    member && mestre
      ? await c.repositories.publicBiography.findByMemberId(tenantId, member.id).catch(() => null)
      : null;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <header>
        <Link
          href={EDITAR_PERFIL_PATH}
          className="text-sm font-extrabold text-[#8a6d12] underline decoration-[#c9a227] decoration-2 underline-offset-4"
        >
          ← Editar perfil
        </Link>
        <h1 className="font-display m-0 mt-2 text-3xl font-bold text-[#0b1f3a]">
          Biografia pública
        </h1>
        <p className="m-0 mt-1 text-[15px] leading-relaxed text-[#43536b]">
          É o que aparece no site quando alguém toca no seu nome, na Galeria de Ex-Veneráveis e em
          Gestões. Você escolhe o que fica à mostra e publica sozinho. Cada mudança fica na
          Auditoria, e a Administração pode corrigir.
        </p>
      </header>
      {!member ? (
        <p className="m-0 rounded-3xl border border-[#e7dfca] bg-white p-5 text-[15px] text-[#43536b]">
          Seu login ainda não está ligado a um cadastro de Irmão. A Administração pode ligar no
          cadastro.
        </p>
      ) : !mestre ? (
        <p className="m-0 rounded-3xl border border-[#e7dfca] bg-white p-5 text-[15px] text-[#43536b]">
          A Biografia pública é dos Mestres Instalados. Se você já foi Venerável Mestre e este
          título não aparece no seu cadastro, fale com a Secretaria.
        </p>
      ) : (
        <PublicBiographyEditor
          valores={editorValues(bio, member.nomeCompleto)}
          modo="irmao"
          falecido={false}
          action={saveMyPublicBiographyAction}
        />
      )}
    </div>
  );
}
