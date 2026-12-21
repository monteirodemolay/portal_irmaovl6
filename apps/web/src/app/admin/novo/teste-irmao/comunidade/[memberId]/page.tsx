import Link from '@/components/link';
import { hasPermission, resolvePublicationViewer } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { DadosDaAdministracao } from '@/modules/central/components/dados-da-administracao';
import { LegadoSecretariaCard } from '@/modules/family-legacy/components/legado-secretaria-card';
import { requireSession } from '@/lib/auth/require-session';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { card, linkAcaoClaro, safe, selo, vazio } from '../../etapa2-ui';
import { PERFIL_COMUNIDADE, PerfilIrmaoView } from '../../perfil-irmao-view';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { carregarVinculosDoPerfil } from '../../perfil-vinculos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Perfil do Irmão · Portal do Irmão · Verdadeira Luz nº 06' };

// Perfil do outro Irmão no desenho aprovado em 18/12/2026. O desenho mora
// em perfil-irmao-view.tsx, compartilhado com o "Meu perfil".
export default async function PerfilIrmaoPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { memberId } = await params;
  const container = createServerContainer();

  const [resultado, visitante, snap] = await Promise.all([
    safe(() => container.useCases.getPublicMemberProfile.execute(ctx, memberId)),
    findOwnMember(session),
    safe(() => getBusinessSnapshot(ctx.tenantId)),
  ]);
  const perfil = resultado?.ok ? resultado.value : null;
  // Bloco "Dados do cadastro" (decisão de 20/12/2026): Venerável,
  // Secretário, Tesoureiro e Administração consultam o cadastro inteiro,
  // além do que o Irmão autorizou mostrar aos outros.
  const podeVerCadastro =
    hasPermission(ctx, 'member:update') || hasPermission(ctx, 'member:export');
  const memberParaAdministracao =
    perfil && podeVerCadastro
      ? await safe(() => container.repositories.member.findById(memberId))
      : null;

  if (!perfil) {
    return (
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <section className={card}>
          <span className={selo}>Perfil do Irmão</span>
          <p className={vazio}>
            Este perfil não está disponível para o seu acesso ou o cadastro não foi encontrado.
          </p>
          <p className="m-0 mt-3">
            <Link href={PERFIL_COMUNIDADE} className={linkAcaoClaro}>
              Voltar à Comunidade
            </Link>
          </p>
        </section>
      </div>
    );
  }

  const vinculos = await carregarVinculosDoPerfil({
    container,
    ctx,
    memberId,
    nome: perfil.nomeCompleto,
    proprio: visitante?.id === memberId,
    // Memória fotográfica conforme a autorização do próprio Irmão.
    fotosAutorizadas: visitante?.id === memberId || perfil.memoriaFotografica !== null,
    viewer: await resolvePublicationViewer(
      { memberRepository: container.repositories.member },
      ctx,
    ),
  });

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {memberParaAdministracao ? (
        <DadosDaAdministracao
          member={memberParaAdministracao}
          podeEditar={hasPermission(ctx, 'member:update')}
        />
      ) : null}
      <PerfilIrmaoView
        perfil={perfil}
        memberId={memberId}
        tenantId={ctx.tenantId}
        snap={snap}
        visitante={visitante}
        vinculos={vinculos}
      />
      {hasPermission(ctx, 'member:update') ? (
        <LegadoSecretariaCard container={container} ctx={ctx} memberId={memberId} />
      ) : null}
    </div>
  );
}
