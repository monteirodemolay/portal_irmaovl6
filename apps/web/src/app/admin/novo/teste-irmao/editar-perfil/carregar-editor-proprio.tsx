import 'server-only';
import type { ReactNode } from 'react';
import { grauFilosoficoDasJornadas, type Member } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import type { requireSession } from '@/lib/auth/require-session';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';
import type { ParteDoPerfil } from '@/lib/membership/partes-do-perfil';
import { LegadoFamiliaEditor } from '@/modules/family-legacy/components/legado-familia-editor';
import { loadLegadoEditorDTO } from '@/modules/family-legacy/lib/load-legado-editor';
import { EditarPerfilForm, type EditarPerfilDados } from './editar-perfil-form';

function iso(data: Date | null | undefined): string {
  if (!data) return '';
  const d = data instanceof Date ? data : new Date(data);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

/**
 * Formulário do próprio Irmão, montado dentro do Meu perfil só com a parte
 * que ele tocou (30/12/2026). Sem `parte`, monta todas: usado quando o perfil
 * ainda não pode ser mostrado.
 */
export async function carregarEditorProprio({
  session,
  container,
  member,
  parte,
}: {
  session: Awaited<ReturnType<typeof requireSession>>;
  container: ServerContainer;
  member: Member;
  parte?: ParteDoPerfil;
}): Promise<ReactNode> {
  const tenantId = session.authContext.tenantId;
  const [central, settings, cunhada, jornadas, honrarias, legado] = await Promise.all([
    container.repositories.memberCentralProfile
      .findByMemberId(tenantId, member.id)
      .catch(() => null),
    container.repositories.publicationSettings
      .findByMemberId(tenantId, member.id)
      .catch(() => null),
    findSpouseLink(container, tenantId, member.id).catch(() => null),
    container.repositories.philosophicalJourney.listByMemberId(tenantId, member.id).catch(() => []),
    container.useCases.listHonors.execute(session.authContext, member.id).catch(() => null),
    !parte || parte === 'familia'
      ? loadLegadoEditorDTO(container, session.authContext, member.id).catch(() => null)
      : null,
  ]);

  const dados: EditarPerfilDados = {
    nomeCompleto: member.nomeCompleto,
    fotoUrl: member.fotoUrl,
    fotoAjuste: member.fotoAjuste ?? null,
    grau: member.grau,
    grauFilosofico: member.grauFilosofico ?? null,
    mostrarGrauFilosofico: member.mostrarGrauFilosofico ?? false,
    email: member.email ?? '',
    telefone: member.telefone ?? '',
    // Fonte única (20/12/2026): o WhatsApp antigo das redes preenche o campo
    // enquanto o cadastro estiver vazio; ao salvar, fica no cadastro.
    whatsapp: member.whatsapp || central?.externalLinks.whatsapp || '',
    dataNascimento: iso(member.dataNascimento),
    dataIniciacao: iso(member.dataIniciacao),
    dataElevacao: iso(member.dataElevacao),
    dataExaltacao: iso(member.dataExaltacao),
    profissao: member.profissao ?? '',
    empresa: member.empresa ?? '',
    estadoCivil: member.estadoCivil ?? '',
    conjugeNome: member.conjugeNome ?? '',
    fotoCunhadaUrl: cunhada?.person.fotoUrl ?? null,
    cunhadaVisivelIrmaos: cunhada
      ? ['members', 'archive'].includes(cunhada.relation.visibility)
      : false,
    conjugeDataNascimento: iso(member.conjugeDataNascimento),
    dataCasamento: iso(member.dataCasamento),
    filhos: member.filhos ?? [],
    conjugeWhatsapp: member.conjugeWhatsapp ?? '',
    endereco: {
      logradouro: member.endereco?.logradouro ?? '',
      numero: member.endereco?.numero ?? '',
      bairro: member.endereco?.bairro ?? '',
      cidade: member.endereco?.cidade ?? '',
      estado: member.endereco?.estado ?? '',
      pais: member.endereco?.pais ?? 'Brasil',
      cep: member.endereco?.cep ?? '',
    },
    autorizaDivulgacaoExterna: member.autorizaDivulgacaoExterna ?? false,
    apresentacao: central?.apresentacao || member.biografia || '',
    interesses: central?.interesses ?? '',
    formacao: central?.formacao ?? '',
    resumoProfissional: central?.resumoProfissional ?? '',
    competencias: (central?.competencias ?? []).join(', '),
    servicos: (central?.servicos ?? []).join(', '),
    links: {
      whatsapp: central?.externalLinks.whatsapp ?? '',
      instagram: central?.externalLinks.instagram || member.redesSociais?.instagram || '',
      facebook: central?.externalLinks.facebook || member.redesSociais?.facebook || '',
      linkedin: central?.externalLinks.linkedin || member.redesSociais?.linkedin || '',
      lattes: central?.externalLinks.lattes ?? '',
      site: central?.externalLinks.site ?? '',
    },
    negociosJson: JSON.stringify(central?.negocios ?? []),
    historicoJson: JSON.stringify(central?.historicoProfissional ?? []),
    formacaoAcademicaJson: JSON.stringify(central?.formacaoAcademica ?? []),
    afiliacoesJson: JSON.stringify(central?.afiliacoes ?? []),
    blocks: settings ? { ...settings.blocks } : null,
    contacts: settings ? { ...settings.contacts } : null,
    linksVisibilidade: settings ? { ...settings.externalLinks } : null,
    cim: member.cim ?? '',
    situacaoRotulo: MEMBER_SITUATION_STATUS_LABELS[member.situacao] ?? member.situacao,
    cidadeExibicao: central?.cidadeExibicao ?? '',
    lojasVisitadas: central?.lojasVisitadas ?? '',
    interessesMaconicos: central?.interessesMaconicos ?? '',
    // Sem escolha registrada, a caixa começa com o que o Irmão já tinha
    // decidido para a cunhada (foto escondida continua escondida); sem
    // cunhada em Família e Legado, começa marcada, como era antes.
    familiaVisivel:
      member.familiaVisivelIrmaos ??
      (cunhada ? ['members', 'archive'].includes(cunhada.relation.visibility) : true),
    grauDaSecretaria: grauFilosoficoDasJornadas(jornadas),
    temHonrarias: Array.isArray(honrarias) && honrarias.length > 0,
  };

  return (
    <EditarPerfilForm
      key={parte ?? 'todas'}
      dados={dados}
      somente={parte}
      depoisDaFamilia={legado ? <LegadoFamiliaEditor legado={legado} /> : null}
    />
  );
}
