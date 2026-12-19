import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { Card, CardContent, CardHeader, CardTitle } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import {
  updateMemberIdentityAction,
  updateMemberProfileAction,
} from '@/modules/membership/actions/member-actions';
import { DeleteMemberButton } from '@/modules/membership/components/delete-member-button';
import { AccessCard } from '@/modules/membership/components/access-card';
import { MemberIdentityCard } from '@/modules/membership/components/admin-only/member-identity-card';
import { MemberMasonicDataCard } from '@/modules/membership/components/admin-only/member-masonic-data-card';
import { MemberNotesCard } from '@/modules/membership/components/admin-only/member-notes-card';
import { MemberMemorialCard } from '@/modules/membership/components/admin-only/member-memorial-card';
import { updateMemberMemorialMessageAction } from '@/modules/membership/actions/member-memorial-actions';
import { AddressMaritalCard } from '@/modules/membership/components/profile-fields/address-marital-card';
import { ProfessionalCard } from '@/modules/membership/components/profile-fields/professional-card';
import { CompanyCard } from '@/modules/membership/components/profile-fields/company-card';
import { ContactsCard } from '@/modules/membership/components/profile-fields/contacts-card';
import { SituacaoMaconicaCard } from '@/modules/membership/components/situacao/situacao-maconica-card';
import { MemberTitlesCard } from '@/modules/honors/components/member-titles-card';
import { HonorsCard } from '@/modules/honors/components/honors-card';
import { PhilosophicalJourneyCard } from '@/modules/honors/components/philosophical-journey-card';
import { listUsedProfessions } from '@/modules/membership/lib/list-used-professions';
import { listUsedCompanies } from '@/modules/membership/lib/list-used-companies';
import { MemberAvatar } from '@/components/membership/member-avatar';
import { MemberDegreeBadge } from '@/components/membership/member-degree-badge';
import { faltasDaFicha } from '@/modules/admin/lib/acompanhamentos';
import { SecaoFicha } from '@/modules/membership/components/secao-ficha';

/**
 * Corpo completo de edição de um Irmão (permissão + fetch + os 9 cartões) —
 * compartilhado entre a página cheia (`/admin/pessoas/irmaos/[memberId]`) e
 * o painel lateral aberto a partir da listagem (rota interceptada
 * `@drawer/(.)[memberId]`). Nenhuma das duas telas duplica essa lógica;
 * a única diferença é o wrapper visual (página vs. `DrawerContent`).
 */
export async function MemberEditPanel({ memberId }: { memberId: string }) {
  const session = await requirePagePermission('member:update');

  const container = createServerContainer();
  const member = await container.repositories.member.findById(memberId);
  // `deletedAt` (arquivado — situação inativa, mesclado como duplicado
  // etc.) NÃO bloqueia o Administrador editar: ele continua precisando
  // corrigir dados (foto, principalmente) de Irmãos antigos/falecidos ou
  // desfazer uma mesclagem equivocada. Só um `id` inexistente é 404 de
  // verdade.
  if (!member) notFound();

  const [
    roles,
    accessUser,
    customProfessions,
    customCompanies,
    situacaoVigente,
    situacaoHistorico,
    memberTitles,
    honors,
    philosophicalJourneys,
  ] = await Promise.all([
    container.useCases.listRoles.execute(session.authContext),
    member.userId ? container.repositories.user.findById(member.userId) : Promise.resolve(null),
    listUsedProfessions(container, session.authContext),
    listUsedCompanies(container, session.authContext),
    container.repositories.memberSituationRecord.findVigenteByMemberId(memberId),
    container.repositories.memberSituationRecord.listByMemberId(memberId),
    container.useCases.listMemberTitles.execute(session.authContext, memberId),
    container.useCases.listHonors.execute(session.authContext, memberId),
    container.useCases.listPhilosophicalJourneys.execute(session.authContext, memberId),
  ]);
  const isSelf = accessUser?.id === session.authContext.uid;
  const faltas = faltasDaFicha(member);

  const boundUpdateProfile = updateMemberProfileAction.bind(null, memberId);
  const boundUpdateIdentity = updateMemberIdentityAction.bind(null, memberId);
  const boundUpdateMemorialMessage = updateMemberMemorialMessageAction.bind(null, memberId);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MemberAvatar fotoUrl={member.fotoUrl} nome={member.nomeCompleto} className="h-12 w-12" />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">{member.nomeCompleto}</h1>
            <MemberDegreeBadge grau={member.grau} compact />
          </div>
        </div>
        <DeleteMemberButton memberId={member.id} memberName={member.nomeCompleto} />
      </div>

      <p className="m-0 text-sm text-[#5b687d]">
        Esta é a mesma ficha que o Secretário e a Administração usam. Toque em cada parte para
        abrir. Toda mudança fica registrada na Auditoria.
      </p>

      <div className="flex max-w-3xl flex-col gap-3">
        <SecaoFicha
          titulo="Situação e acesso"
          resumo="Situação na Loja e login no Portal."
          faltas={member.userId ? [] : ['acesso ao Portal']}
          ajuda="Mude a situação (ativo, licenciado...) pelo botão da própria situação. O acesso mostra se o Irmão já entra no Portal e com qual papel."
          aberta
        >
          <SituacaoMaconicaCard
            member={member}
            vigente={situacaoVigente}
            historico={situacaoHistorico}
          />
          <Card>
            <CardHeader>
              <CardTitle>Acesso ao Portal</CardTitle>
            </CardHeader>
            <CardContent>
              <AccessCard
                memberId={member.id}
                roles={roles}
                accessUser={accessUser}
                isSelf={isSelf}
                isInMemoriam={member.situacao === 'falecido'}
              />
            </CardContent>
          </Card>
        </SecaoFicha>

        {/*
          `key={member.updatedAt.getTime()}` nos cartões que guardam
          rascunho lido só na montagem: sem ela, um salvamento não
          atualizava a tela. O cartão de família se ressincroniza sozinho
          e fica sem `key` de propósito (remontar travava o botão).
        */}
        <SecaoFicha
          titulo="Identidade e dados maçônicos"
          resumo="Nome, foto, CIM, grau e datas."
          faltas={faltas.filter((f) =>
            ['CIM', 'nascimento', 'iniciação', 'elevação', 'exaltação', 'foto'].includes(f),
          )}
          ajuda="Nome completo, foto, nascimento, CIM, grau e as datas de Iniciação, Elevação e Exaltação. O próprio Irmão pode corrigir o nome; grau, CIM e datas maçônicas só aqui."
        >
          {member.situacao === 'falecido' && (
            <MemberMemorialCard
              key={member.updatedAt.getTime()}
              member={member}
              action={boundUpdateMemorialMessage}
            />
          )}
          <MemberIdentityCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateIdentity}
          />
          <MemberMasonicDataCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateIdentity}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="Contatos"
          resumo="WhatsApp, telefone, e-mail e redes."
          faltas={faltas.filter((f) => ['WhatsApp', 'e-mail'].includes(f))}
          ajuda="WhatsApp e e-mail são usados pela Loja para avisos e parabéns."
        >
          <ContactsCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateProfile}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="Família e endereço"
          resumo="Estado civil, cunhada, filhos e endereço."
          ajuda="Cunhada e filhos aparecem nos aniversários do Chanceler. Em cada filho, marque se é filho ou filha."
        >
          <AddressMaritalCard member={member} action={boundUpdateProfile} />
        </SecaoFicha>

        <SecaoFicha
          titulo="Profissão e empresa"
          resumo="Profissão, situação profissional e empresa."
          ajuda="Profissão e empresa ajudam a Loja a saber com quem contar. Não aparecem fora do Portal."
        >
          <ProfessionalCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateProfile}
            customProfessions={customProfessions}
          />
          <CompanyCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateProfile}
            knownCompanies={customCompanies}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="Honrarias e títulos"
          resumo="Títulos, honrarias e graus filosóficos."
          ajuda="O que entra aqui aparece na Galeria de Honra do Portal."
        >
          <MemberTitlesCard memberId={member.id} titles={memberTitles} />
          <HonorsCard memberId={member.id} honors={honors} />
          <PhilosophicalJourneyCard memberId={member.id} journeys={philosophicalJourneys} />
        </SecaoFicha>

        <SecaoFicha
          titulo="Observações da Secretaria"
          resumo="Anotações internas, que o Irmão não vê."
          ajuda="Use para lembretes da Secretaria. Só quem cuida de cadastros vê."
        >
          <MemberNotesCard
            key={member.updatedAt.getTime()}
            member={member}
            action={boundUpdateIdentity}
          />
        </SecaoFicha>
      </div>
    </div>
  );
}
