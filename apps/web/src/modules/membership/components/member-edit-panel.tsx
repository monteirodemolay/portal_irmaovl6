import Link from '@/components/link';
import { notFound } from 'next/navigation';
import * as Sentry from '@sentry/nextjs';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@vl6/ui';
import { requireSession } from '@/lib/auth/require-session';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';
import { DadosDaAdministracao } from '@/modules/central/components/dados-da-administracao';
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
import { listUsedInstitutions } from '@/modules/membership/lib/list-used-institutions';
import { MemberAvatar } from '@/components/membership/member-avatar';
import { MemberDegreeBadge } from '@/components/membership/member-degree-badge';
import { faltasDaFicha } from '@/modules/admin/lib/acompanhamentos';
import { SecaoFicha } from '@/modules/membership/components/secao-ficha';
import { AssistedContentSections } from '@/modules/central/components/assisted/assisted-content-sections';
import { ConsentActionsPanel } from '@/modules/central/components/assisted/consent-actions-panel';
import { PreviewAsOthersDialog } from '@/modules/central/components/meu-espaco/preview-as-others-dialog';
import {
  ReactivateCentralProfileButton,
  SuspendCentralProfileButton,
} from '@/modules/central/components/central-moderation-actions';
import { PERFIL_IRMAO_PATH } from '@/lib/membership/portal-paths';
import { MemberPublicBiographySection } from '@/modules/public-biography/components/member-public-biography-section';

/**
 * Ficha única do Irmão na Gestão (decisão de Luís, 20/12/2026). A mesma
 * ficha abre pela lista (painel lateral, rota interceptada
 * `@drawer/(.)[memberId]`), pelo link direto e pelo botão "Abrir a ficha"
 * do perfil (`/admin/pessoas/irmaos/[memberId]`). As dez seções seguem a
 * mesma ordem do Editar perfil do Irmão no Portal:
 * 1 Foto e identificação, 2 Dados pessoais, 3 Contatos e redes,
 * 4 Endereço, 5 Família, 6 Maçonaria, 7 Trabalho e formação,
 * 8 Apresentação, 9 Privacidade, 10 Só a Administração e 11 Biografia
 * pública (pop-up dos Ex-Veneráveis, 20/12/2026).
 * Substituiu a antiga página cheia (`AssistedMemberEditor`), que era outra
 * tela com outros campos. Toda gravação passa pela Auditoria.
 */
export async function MemberEditPanel({ memberId }: { memberId: string }) {
  const session = await requireSession();
  const podeEditar = hasPermission(session.authContext, 'member:update');
  // Tesoureiro (`member:export`, sem `member:update`) abre a ficha só para
  // leitura (decisão de Luís, 20/12/2026).
  if (!podeEditar && !hasPermission(session.authContext, 'member:export')) notFound();

  const container = createServerContainer();
  const member = await container.repositories.member.findById(memberId);
  // `deletedAt` (arquivado, mesclado como duplicado etc.) NÃO bloqueia o
  // Administrador editar: só um `id` inexistente é 404 de verdade.
  if (!member) notFound();

  if (!podeEditar) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <MemberAvatar
              fotoUrl={member.fotoUrl}
              nome={member.nomeCompleto}
              className="h-12 w-12"
            />
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{member.nomeCompleto}</h1>
              <MemberDegreeBadge grau={member.grau} compact />
            </div>
          </div>
          <Link
            href={`${PERFIL_IRMAO_PATH}/${memberId}`}
            className="w-fit rounded-xl border border-[#c9a54a] px-3 py-2 text-sm font-semibold text-[#0b1f3a]"
          >
            Ver o perfil
          </Link>
        </div>
        <p className="m-0 text-sm text-[#5b687d]">
          Seu perfil da Gestão vê esta ficha só para leitura. Alterações ficam com o Secretário e a
          Administração.
        </p>
        <div className="max-w-3xl">
          <DadosDaAdministracao member={member} podeEditar={false} />
        </div>
      </div>
    );
  }

  const tenantId = session.authContext.tenantId;
  const [
    roles,
    accessUser,
    customProfessions,
    customCompanies,
    customInstitutions,
    situacaoVigente,
    situacaoHistorico,
    memberTitles,
    honors,
    philosophicalJourneys,
    profile,
    settings,
    consentHistory,
    previewResult,
    cunhada,
  ] = await Promise.all([
    container.useCases.listRoles.execute(session.authContext),
    member.userId ? container.repositories.user.findById(member.userId) : Promise.resolve(null),
    listUsedProfessions(container, session.authContext),
    listUsedCompanies(container, session.authContext),
    listUsedInstitutions(container, session.authContext),
    container.repositories.memberSituationRecord.findVigenteByMemberId(memberId),
    container.repositories.memberSituationRecord.listByMemberId(memberId),
    container.useCases.listMemberTitles.execute(session.authContext, memberId),
    container.useCases.listHonors.execute(session.authContext, memberId),
    container.useCases.listPhilosophicalJourneys.execute(session.authContext, memberId),
    container.repositories.memberCentralProfile.findByMemberId(tenantId, memberId),
    container.repositories.publicationSettings.findByMemberId(tenantId, memberId),
    // Informativo: depende de índice composto; nunca derruba a ficha.
    container.repositories.publicationConsent
      .listByMemberId(tenantId, memberId)
      .catch((error: unknown) => {
        logger.error('Falha ao carregar histórico de consentimento de publicação', {
          route: 'MemberEditPanel',
          memberId,
          ...errorToLogContext(error),
        });
        Sentry.captureException(error, { tags: { route: 'MemberEditPanel:consentHistory' } });
        return [];
      }),
    // Exige `memberDirectory:read`; falha só esconde o "Ver como os Irmãos veem".
    container.useCases.getPublicMemberProfile
      .execute(session.authContext, memberId)
      .catch(() => null),
    findSpouseLink(container, tenantId, memberId).catch(() => null),
  ]);
  // Sem escolha registrada, a caixa da família parte do que o Irmão já
  // decidiu para a cunhada em Família e Legado (decisão de Luís, 20/12/2026).
  const familiaVisivelPadrao = cunhada
    ? ['members', 'archive'].includes(cunhada.relation.visibility)
    : true;
  const isSelf = accessUser?.id === session.authContext.uid;
  const faltas = faltasDaFicha(member);
  const podeAuditoria = hasPermission(session.authContext, 'auditLog:read');
  // Apresentação, currículo, redes e consentimentos gravam no perfil da
  // Central, que exige `memberCentral:manage` (Secretário e Administração).
  const podeCentral = hasPermission(session.authContext, 'memberCentral:manage');

  const boundUpdateProfile = updateMemberProfileAction.bind(null, memberId);
  const boundUpdateIdentity = updateMemberIdentityAction.bind(null, memberId);
  const boundUpdateMemorialMessage = updateMemberMemorialMessageAction.bind(null, memberId);
  const chave = member.updatedAt.getTime();
  // Fontes únicas (20/12/2026): enquanto o novo lugar estiver vazio, o dado
  // antigo aparece preenchido no formulário; ao salvar, passa a morar lá.
  const memberComReservas = {
    ...member,
    whatsapp: member.whatsapp || profile?.externalLinks.whatsapp || null,
  };
  const profileComReservas = profile
    ? {
        ...profile,
        apresentacao: profile.apresentacao || member.biografia || null,
        externalLinks: {
          ...profile.externalLinks,
          instagram: profile.externalLinks.instagram || member.redesSociais?.instagram || null,
          facebook: profile.externalLinks.facebook || member.redesSociais?.facebook || null,
          linkedin: profile.externalLinks.linkedin || member.redesSociais?.linkedin || null,
        },
      }
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <MemberAvatar fotoUrl={member.fotoUrl} nome={member.nomeCompleto} className="h-12 w-12" />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">{member.nomeCompleto}</h1>
            <MemberDegreeBadge grau={member.grau} compact />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`${PERFIL_IRMAO_PATH}/${memberId}`}
            className="rounded-xl border border-[#c9a54a] px-3 py-2 text-sm font-semibold text-[#0b1f3a]"
          >
            Ver o perfil
          </Link>
          {previewResult?.ok && previewResult.value && (
            <PreviewAsOthersDialog previewDto={previewResult.value} />
          )}
        </div>
      </div>

      <p className="m-0 text-sm text-[#5b687d]">
        Esta é a mesma ficha que o Irmão vê no Portal, na mesma ordem. Toque em cada parte para
        abrir. Toda mudança fica registrada na Auditoria.
      </p>

      {/*
        `key={chave}` nos cartões que guardam rascunho lido só na montagem:
        sem ela, um salvamento não atualizava a tela. O cartão de família e
        endereço se ressincroniza sozinho e fica sem `key` de propósito
        (remontar no meio do salvamento travava o botão).
      */}
      <div className="flex max-w-3xl flex-col gap-3">
        <SecaoFicha
          titulo="1. Foto e identificação"
          resumo="Foto, nome, e-mail de contato e situação na Loja."
          faltas={faltas.filter((f) => ['foto', 'e-mail'].includes(f))}
          ajuda="Nome completo, foto e e-mail de contato. A situação (ativo, licenciado, falecido...) muda pelo botão da própria situação e guarda o histórico."
          aberta
        >
          <MemberIdentityCard key={chave} member={member} action={boundUpdateIdentity} />
          <SituacaoMaconicaCard
            member={member}
            vigente={situacaoVigente}
            historico={situacaoHistorico}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="2. Dados pessoais"
          resumo="Data de nascimento."
          faltas={faltas.filter((f) => f === 'nascimento')}
          ajuda="Sem o ano, guarde só o dia e o mês: os lembretes de aniversário continuam funcionando."
        >
          <MemberMasonicDataCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            partes={['pessoal']}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="3. Contatos e redes"
          resumo="WhatsApp, telefone e redes sociais."
          faltas={faltas.filter((f) => f === 'WhatsApp')}
          ajuda="O WhatsApp fica só aqui e é o usado pela Loja para avisos e parabéns. Quem vê cada contato segue a Privacidade."
        >
          <ContactsCard key={chave} member={memberComReservas} action={boundUpdateProfile} />
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['redes']}
            />
          )}
        </SecaoFicha>

        <SecaoFicha
          titulo="4. Endereço"
          resumo="Endereço completo e a cidade mostrada no perfil."
          ajuda="O endereço é de uso interno da Secretaria. A cidade mostrada no perfil é o que os Irmãos veem."
        >
          <AddressMaritalCard member={member} action={boundUpdateProfile} partes={['endereco']} />
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['cidade']}
            />
          )}
        </SecaoFicha>

        <SecaoFicha
          titulo="5. Família"
          resumo="Estado civil, cunhada e filhos."
          ajuda="Cunhada e filhos aparecem nos aniversários do Chanceler. Em cada filho, marque se é filho ou filha. Quem vê segue a escolha do Irmão na Privacidade."
        >
          <AddressMaritalCard
            member={member}
            action={boundUpdateProfile}
            partes={['familia']}
            familiaVisivelPadrao={familiaVisivelPadrao}
          />
        </SecaoFicha>

        <SecaoFicha
          titulo="6. Maçonaria"
          resumo="CIM, grau, datas, honrarias, títulos e graus filosóficos."
          faltas={faltas.filter((f) => ['CIM', 'iniciação', 'elevação', 'exaltação'].includes(f))}
          ajuda="Grau, CIM e datas maçônicas só a Secretaria altera. O grau filosófico que vale é o lançado aqui nas Jornadas; sem lançamento, aparece o que o Irmão informou."
        >
          <MemberMasonicDataCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            partes={['maconico']}
          />
          <MemberTitlesCard memberId={member.id} titles={memberTitles} />
          <HonorsCard memberId={member.id} honors={honors} />
          <PhilosophicalJourneyCard memberId={member.id} journeys={philosophicalJourneys} />
        </SecaoFicha>

        <SecaoFicha
          titulo="7. Trabalho e formação"
          resumo="Profissão, empresa, atuação, histórico e formação."
          ajuda="Profissão e empresa ajudam a Loja a saber com quem contar. Empresas para divulgar aos Irmãos ficam no VL6 Business."
        >
          <ProfessionalCard
            key={chave}
            member={member}
            action={boundUpdateProfile}
            customProfessions={customProfessions}
          />
          <CompanyCard
            key={chave}
            member={member}
            action={boundUpdateProfile}
            knownCompanies={customCompanies}
          />
          <p className="m-0 text-sm text-[#5b687d]">
            Empresas e atividades para divulgar aos Irmãos se cadastram uma vez, no{' '}
            <Link href="/admin/pessoas/business" className="font-semibold text-[#8a6a1f] underline">
              VL6 Business
            </Link>
            .
          </p>
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              knownCompanies={customCompanies}
              knownInstitutions={customInstitutions}
              partes={['profissional']}
            />
          )}
        </SecaoFicha>

        <SecaoFicha
          titulo="8. Apresentação"
          resumo="Texto que os Irmãos leem no perfil."
          ajuda="Apresentação, interesses e lojas visitadas. Aparece no perfil quando o Irmão publica o perfil."
        >
          {podeCentral ? (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['apresentacao']}
            />
          ) : (
            <p className="text-sm text-[#5b687d]">Seu perfil da Gestão não edita esta parte.</p>
          )}
        </SecaoFicha>

        <SecaoFicha
          titulo="9. Privacidade"
          resumo="O que os outros Irmãos veem e a divulgação externa."
          ajuda="Registre o consentimento, publique os blocos autorizados ou revogue. Tudo fica rastreado."
        >
          {podeCentral && (
            <ConsentActionsPanel
              memberId={memberId}
              settings={settings}
              consentHistory={consentHistory}
            />
          )}
          <MemberNotesCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            parte="divulgacao"
          />
          {podeCentral && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted text-xs font-semibold uppercase tracking-wide">
                Moderação administrativa
              </span>
              {settings?.suspendedAt ? (
                <ReactivateCentralProfileButton memberId={memberId} />
              ) : (
                <SuspendCentralProfileButton memberId={memberId} memberName={member.nomeCompleto} />
              )}
            </div>
          )}
        </SecaoFicha>

        <SecaoFicha
          titulo="10. Só a Administração"
          resumo="Observações, homenagem, acesso ao Portal e histórico."
          faltas={member.userId ? [] : ['acesso ao Portal']}
          ajuda="O Irmão não vê esta parte. O acesso mostra se o Irmão já entra no Portal e com qual papel."
        >
          <MemberNotesCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            parte="observacoes"
          />
          {member.situacao === 'falecido' && (
            <MemberMemorialCard key={chave} member={member} action={boundUpdateMemorialMessage} />
          )}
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
          <div className="flex flex-wrap items-center gap-3">
            {podeAuditoria ? (
              <Link
                href={`/admin/configuracoes/auditoria?modulo=members&registro=${memberId}`}
                className="text-sm font-semibold text-[#8a6a1f] underline"
              >
                Histórico de alterações deste cadastro
              </Link>
            ) : null}
            <DeleteMemberButton memberId={member.id} memberName={member.nomeCompleto} />
          </div>
        </SecaoFicha>

        <SecaoFicha
          titulo="11. Biografia pública"
          resumo="O pop-up do Ex-Venerável no site, e o link da família."
          ajuda="Para Mestres Instalados e Ex-Veneráveis. A Administração escreve ou corrige; o texto da família só aparece depois de aprovado. Tudo fica na Auditoria."
        >
          <MemberPublicBiographySection
            tenantId={tenantId}
            memberId={member.id}
            nomeCompleto={member.nomeCompleto}
            falecido={member.situacao === 'falecido'}
          />
        </SecaoFicha>
      </div>
    </div>
  );
}
