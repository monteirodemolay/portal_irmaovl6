import { hasPermission } from '@vl6/domain';
import type { Member } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import type { requireSession } from '@/lib/auth/require-session';
import { MemberAvatar } from '@/components/membership/member-avatar';
import { MemberDegreeBadge } from '@/components/membership/member-degree-badge';
import { SecaoFicha } from './secao-ficha';
import { carregarSecoesDaFicha } from './secoes-da-ficha';

/**
 * Reserva da Gestão para cadastros SEM perfil no Portal (conta de teste ou
 * perfil fora do alcance de quem abre). Todo Irmão com perfil é editado no
 * próprio Perfil, pela canetinha (30/12/2026): a tela é uma só e estas
 * seções são exatamente as mesmas de lá.
 */
export async function MemberEditPanel({
  session,
  container,
  member,
}: {
  session: Awaited<ReturnType<typeof requireSession>>;
  container: ServerContainer;
  member: Member;
}) {
  const podeEditar = hasPermission(session.authContext, 'member:update');
  const secoes = podeEditar ? await carregarSecoesDaFicha({ session, container, member }) : [];
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <MemberAvatar fotoUrl={member.fotoUrl} nome={member.nomeCompleto} className="h-12 w-12" />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">{member.nomeCompleto}</h1>
          <MemberDegreeBadge grau={member.grau} compact />
        </div>
      </div>
      <p className="m-0 text-sm text-[#5b687d]">
        Este cadastro não tem perfil no Portal, por isso abre aqui. Toda mudança fica registrada na
        Auditoria.
      </p>
      <div className="flex max-w-3xl flex-col gap-3">
        {secoes.map((s, i) => (
          <SecaoFicha
            key={s.parte}
            titulo={s.titulo}
            resumo={s.resumo}
            faltas={s.faltas}
            ajuda={s.ajuda}
            aberta={i === 0}
          >
            {s.conteudo}
          </SecaoFicha>
        ))}
      </div>
    </div>
  );
}
