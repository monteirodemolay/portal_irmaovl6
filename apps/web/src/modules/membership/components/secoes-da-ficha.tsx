import 'server-only';
import Link from '@/components/link';
import type { ReactNode } from 'react';
import * as Sentry from '@sentry/nextjs';
import { hasPermission, type Member, isActiveActivity } from '@vl6/domain';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { curriculoDoIrmao, temDadosSoNoCurriculo } from '@/lib/membership/curriculo-unico';
import type { ServerContainer } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@vl6/ui';
import type { requireSession } from '@/lib/auth/require-session';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';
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
import { faltasDaFicha } from '@/modules/membership/lib/acompanhamentos';
import { AssistedContentSections } from '@/modules/central/components/assisted/assisted-content-sections';
import { AfiliacoesTab } from '@/modules/central/components/meu-espaco/afiliacoes-tab';
import { updateMemberCentralProfileAssistedAction } from '@/modules/central/actions/admin-central-actions';
import { ConsentActionsPanel } from '@/modules/central/components/assisted/consent-actions-panel';
import {
  ReactivateCentralProfileButton,
  SuspendCentralProfileButton,
} from '@/modules/central/components/central-moderation-actions';
import { MemberPublicBiographySection } from '@/modules/public-biography/components/member-public-biography-section';

import type { ParteDoPerfil } from '@/lib/membership/partes-do-perfil';
import { CunhadaFotoCard } from '@/modules/family-legacy/components/cunhada-foto-card';
import { LegadoFamiliaEditor } from '@/modules/family-legacy/components/legado-familia-editor';
import { LegadoSecretariaCard } from '@/modules/family-legacy/components/legado-secretaria-card';
import { loadLegadoEditorDTO } from '@/modules/family-legacy/lib/load-legado-editor';

/**
 * Formulários do cadastro do Irmão para a Gestão, um conjunto por parte do
 * perfil. Usados dentro do próprio Perfil, onde a canetinha abre só a parte
 * tocada (30/12/2026), e na página de reserva dos cadastros sem perfil
 * (arquivados e contas de teste). `partes` limita as leituras do Firestore
 * ao que a tela vai mostrar. Quem chama confere `member:update`.
 */
export interface SecaoDaFicha {
  parte: ParteDoPerfil;
  titulo: string;
  resumo: string;
  faltas?: string[];
  ajuda: string;
  conteudo: ReactNode;
}

export async function carregarSecoesDaFicha({
  session,
  container,
  member,
  partes,
}: {
  session: Awaited<ReturnType<typeof requireSession>>;
  container: ServerContainer;
  member: Member;
  /** Ausente: todas. */
  partes?: ParteDoPerfil[];
}): Promise<SecaoDaFicha[]> {
  const memberId = member.id;
  const quer = (parte: ParteDoPerfil) => !partes || partes.includes(parte);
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
    cunhada,
    legado,
    business,
  ] = await Promise.all([
    quer('administracao') ? container.useCases.listRoles.execute(session.authContext) : [],
    member.userId && quer('administracao')
      ? container.repositories.user.findById(member.userId)
      : Promise.resolve(null),
    quer('trabalho') ? listUsedProfessions(container, session.authContext) : [],
    quer('trabalho') ? listUsedCompanies(container, session.authContext) : [],
    quer('trabalho') ? listUsedInstitutions(container, session.authContext) : [],
    quer('identificacao')
      ? container.repositories.memberSituationRecord.findVigenteByMemberId(memberId)
      : null,
    quer('identificacao')
      ? container.repositories.memberSituationRecord.listByMemberId(memberId)
      : [],
    quer('maconaria')
      ? container.useCases.listMemberTitles.execute(session.authContext, memberId)
      : [],
    quer('maconaria') ? container.useCases.listHonors.execute(session.authContext, memberId) : [],
    quer('maconaria')
      ? container.useCases.listPhilosophicalJourneys.execute(session.authContext, memberId)
      : [],
    container.repositories.memberCentralProfile.findByMemberId(tenantId, memberId),
    quer('privacidade')
      ? container.repositories.publicationSettings.findByMemberId(tenantId, memberId)
      : null,
    // Informativo: depende de índice composto; nunca derruba a ficha.
    !quer('privacidade')
      ? []
      : container.repositories.publicationConsent
          .listByMemberId(tenantId, memberId)
          .catch((error: unknown) => {
            logger.error('Falha ao carregar histórico de consentimento de publicação', {
              route: 'carregarSecoesDaFicha',
              memberId,
              ...errorToLogContext(error),
            });
            Sentry.captureException(error, {
              tags: { route: 'carregarSecoesDaFicha:consentHistory' },
            });
            return [];
          }),
    quer('familia') ? findSpouseLink(container, tenantId, memberId).catch(() => null) : null,
    quer('familia')
      ? loadLegadoEditorDTO(container, session.authContext, memberId).catch(() => null)
      : null,
    quer('trabalho') ? getBusinessSnapshot(tenantId).catch(() => null) : null,
  ]);
  // Só o próprio Irmão passa o currículo antigo para o perfil, ao salvar.
  const curriculoAPassar = temDadosSoNoCurriculo(curriculoDoIrmao(business?.resumes, memberId));
  const paginasVinculadas = (business?.activities ?? [])
    .filter((a) => a.memberId === memberId && isActiveActivity(a))
    .flatMap((a) => (a.pageId ? [a.pageId] : []));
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

  const secoes: SecaoDaFicha[] = [
    {
      parte: 'identificacao',
      titulo: 'Foto e identificação',
      resumo: 'Foto, nome, e-mail de contato e situação na Loja.',
      faltas: faltas.filter((f) => ['foto', 'e-mail'].includes(f)),
      ajuda:
        'Nome completo, foto e e-mail de contato. A situação (ativo, licenciado, falecido...) muda pelo botão da própria situação e guarda o histórico.',
      conteudo: quer('identificacao') ? (
        <>
          <MemberIdentityCard key={chave} member={member} action={boundUpdateIdentity} />
          <SituacaoMaconicaCard
            member={member}
            vigente={situacaoVigente}
            historico={situacaoHistorico}
          />
        </>
      ) : null,
    },
    {
      parte: 'pessoais',
      titulo: 'Dados pessoais',
      resumo: 'Data de nascimento.',
      faltas: faltas.filter((f) => f === 'nascimento'),
      ajuda:
        'Sem o ano, guarde só o dia e o mês: os lembretes de aniversário continuam funcionando.',
      conteudo: quer('pessoais') ? (
        <>
          <MemberMasonicDataCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            partes={['pessoal']}
          />
        </>
      ) : null,
    },
    {
      parte: 'contatos',
      titulo: 'Contatos e redes',
      resumo: 'WhatsApp, telefone e redes sociais.',
      faltas: faltas.filter((f) => f === 'WhatsApp'),
      ajuda:
        'O WhatsApp fica só aqui e é o usado pela Loja para avisos e parabéns. Quem vê cada contato segue a Privacidade.',
      conteudo: quer('contatos') ? (
        <>
          <ContactsCard key={chave} member={memberComReservas} action={boundUpdateProfile} />
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['redes']}
            />
          )}
        </>
      ) : null,
    },
    {
      parte: 'endereco',
      titulo: 'Endereço',
      resumo: 'Endereço completo e a cidade mostrada no perfil.',
      ajuda:
        'O endereço é de uso interno da Secretaria. A cidade mostrada no perfil é o que os Irmãos veem.',
      conteudo: quer('endereco') ? (
        <>
          <AddressMaritalCard member={member} action={boundUpdateProfile} partes={['endereco']} />
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['cidade']}
            />
          )}
        </>
      ) : null,
    },
    {
      parte: 'familia',
      titulo: 'Família',
      resumo: 'Estado civil, cunhada com foto, filhos e Legado da família.',
      ajuda:
        'Cunhada e filhos aparecem nos aniversários do Chanceler. Em cada filho, marque se é filho ou filha. Quem vê segue a escolha do Irmão na Privacidade.',
      conteudo: quer('familia') ? (
        <>
          <AddressMaritalCard
            member={member}
            action={boundUpdateProfile}
            partes={['familia']}
            familiaVisivelPadrao={familiaVisivelPadrao}
          />
          <CunhadaFotoCard
            memberId={memberId}
            nome={cunhada?.person.nomeCompleto ?? member.conjugeNome ?? null}
            fotoUrl={cunhada?.person.fotoUrl ?? null}
            visivel={familiaVisivelPadrao && member.familiaVisivelIrmaos !== false}
          />
          <LegadoSecretariaCard
            container={container}
            ctx={session.authContext}
            memberId={memberId}
          />
          {legado ? (
            <LegadoFamiliaEditor
              legado={legado}
              secretaria={{ memberId, nome: member.nomeCompleto }}
            />
          ) : null}
        </>
      ) : null,
    },
    {
      parte: 'maconaria',
      titulo: 'Maçonaria',
      resumo: 'CIM, grau, datas, Loja em que iniciou, honrarias, títulos e graus filosóficos.',
      faltas: faltas.filter((f) => ['CIM', 'iniciação', 'elevação', 'exaltação'].includes(f)),
      ajuda:
        'Grau, CIM e datas maçônicas só a Secretaria altera. O grau filosófico que vale é o lançado aqui nas Jornadas; sem lançamento, aparece o que o Irmão informou.',
      conteudo: quer('maconaria') ? (
        <>
          <MemberMasonicDataCard
            key={chave}
            member={member}
            action={boundUpdateIdentity}
            partes={['maconico']}
          />
          <MemberTitlesCard memberId={member.id} titles={memberTitles} />
          <HonorsCard memberId={member.id} honors={honors} />
          <PhilosophicalJourneyCard memberId={member.id} journeys={philosophicalJourneys} />
        </>
      ) : null,
    },
    {
      parte: 'trabalho',
      titulo: 'Trabalho e formação',
      resumo: 'Profissão, empresa, atuação, histórico e formação.',
      ajuda:
        'Profissão e empresa ajudam a Loja a saber com quem contar. Empresas para divulgar aos Irmãos ficam no VL6 Business.',
      conteudo: quer('trabalho') ? (
        <>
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
            <Link
              href={`/admin/pessoas/business/${memberId}`}
              className="font-semibold text-[#8a6a1f] underline"
            >
              VL6 Business
            </Link>
            .
          </p>
          {curriculoAPassar && (
            <p className="m-0 rounded-2xl bg-[#fbf7ec] p-4 text-sm text-[#0b1f3a]">
              Este Irmão ainda tem dados digitados só no currículo do VL6 Business. Eles já aparecem
              no perfil e entram nesta lista quando o próprio Irmão salvar Trabalho e formação.
            </p>
          )}
          {podeCentral && (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              knownCompanies={customCompanies}
              knownInstitutions={customInstitutions}
              paginasVinculadas={paginasVinculadas}
              partes={['profissional']}
            />
          )}
          {podeCentral && (
            <AfiliacoesTab
              profile={profile}
              action={updateMemberCentralProfileAssistedAction.bind(null, memberId)}
              comLogo={false}
            />
          )}
        </>
      ) : null,
    },
    {
      parte: 'apresentacao',
      titulo: 'Apresentação',
      resumo: 'Texto que os Irmãos leem no perfil.',
      ajuda:
        'Apresentação, interesses e lojas visitadas. Aparece no perfil quando o Irmão publica o perfil.',
      conteudo: quer('apresentacao') ? (
        <>
          {podeCentral ? (
            <AssistedContentSections
              memberId={memberId}
              profile={profileComReservas}
              partes={['apresentacao']}
            />
          ) : (
            <p className="text-sm text-[#5b687d]">Seu perfil da Gestão não edita esta parte.</p>
          )}
        </>
      ) : null,
    },
    {
      parte: 'privacidade',
      titulo: 'Privacidade',
      resumo: 'O que os outros Irmãos veem e a divulgação externa.',
      ajuda:
        'Registre o consentimento, publique os blocos autorizados ou revogue. Tudo fica rastreado.',
      conteudo: quer('privacidade') ? (
        <>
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
        </>
      ) : null,
    },
    {
      parte: 'administracao',
      titulo: 'Só a Administração',
      resumo: 'Observações, homenagem, acesso ao Portal e histórico.',
      faltas: member.userId ? [] : ['acesso ao Portal'],
      ajuda:
        'O Irmão não vê esta parte. O acesso mostra se o Irmão já entra no Portal e com qual papel.',
      conteudo: quer('administracao') ? (
        <>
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
        </>
      ) : null,
    },
    {
      parte: 'biografia',
      titulo: 'Biografia pública',
      resumo: 'O pop-up do Ex-Venerável no site, e o link da família.',
      ajuda:
        'Para Mestres Instalados e Ex-Veneráveis. A Administração escreve ou corrige; o texto da família só aparece depois de aprovado. Tudo fica na Auditoria.',
      conteudo: quer('biografia') ? (
        <>
          <MemberPublicBiographySection
            tenantId={tenantId}
            memberId={member.id}
            nomeCompleto={member.nomeCompleto}
            falecido={member.situacao === 'falecido'}
          />
        </>
      ) : null,
    },
  ];
  return secoes.filter((s) => quer(s.parte));
}
