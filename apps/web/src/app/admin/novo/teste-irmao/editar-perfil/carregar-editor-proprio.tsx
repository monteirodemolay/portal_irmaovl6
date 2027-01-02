import 'server-only';
import type { ReactNode } from 'react';
import {
  contatosDoIrmao,
  DADO_EMPRESA,
  grauDaSecretaria,
  grauInformadoPeloIrmao,
  ladosDaEmpresa,
  isActiveActivity,
  origemMaconica,
  type Member,
} from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import type { requireSession } from '@/lib/auth/require-session';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import {
  curriculoDoIrmao,
  mostraPerfilPorPadrao,
  unirCurriculo,
} from '@/lib/membership/curriculo-unico';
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
  const [central, settings, cunhada, jornadas, honrarias, legado, business] = await Promise.all([
    container.repositories.memberCentralProfile
      .findByMemberId(tenantId, member.id)
      .catch(() => null),
    container.repositories.publicationSettings
      .findByMemberId(tenantId, member.id)
      .catch(() => null),
    findSpouseLink(container, tenantId, member.id).catch(() => null),
    // Sem `catch`: com a lista vazia por falha, salvar retiraria o grau informado.
    container.repositories.philosophicalJourney.listByMemberId(tenantId, member.id),
    container.useCases.listHonors.execute(session.authContext, member.id).catch(() => null),
    !parte || parte === 'familia'
      ? loadLegadoEditorDTO(container, session.authContext, member.id).catch(() => null)
      : null,
    !parte || parte === 'trabalho' ? getBusinessSnapshot(tenantId).catch(() => null) : null,
  ]);
  // Cadastro único: o que ainda está só no currículo do VL6 Business já abre
  // aqui, e passa para o perfil quando o Irmão salvar.
  const resume = curriculoDoIrmao(business?.resumes, member.id);
  const curriculo = unirCurriculo(central, resume);

  const contatos = contatosDoIrmao(member, central);
  const informado = grauInformadoPeloIrmao(member, jornadas);
  const dados: EditarPerfilDados = {
    nomeCompleto: member.nomeCompleto,
    fotoUrl: member.fotoUrl,
    fotoAjuste: member.fotoAjuste ?? null,
    grau: member.grau,
    grauFilosofico: informado.grau,
    mostrarGrauFilosofico: informado.mostrar,
    email: member.email ?? '',
    telefone: member.telefone ?? '',
    // Fonte única (20/12/2026): o WhatsApp antigo das redes preenche o campo
    // enquanto o cadastro estiver vazio; ao salvar, fica no cadastro.
    whatsapp: contatos.whatsapp ?? '',
    dataNascimento: iso(member.dataNascimento),
    dataIniciacao: iso(member.dataIniciacao),
    dataElevacao: iso(member.dataElevacao),
    dataExaltacao: iso(member.dataExaltacao),
    profissao: member.profissao ?? '',
    empresaDoCadastro: member.dadosUnificados?.includes(DADO_EMPRESA)
      ? null
      : ladosDaEmpresa(member, central).igual
        ? null
        : member.empresa?.trim() || null,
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
    apresentacao: contatos.apresentacao ?? '',
    interesses: central?.interesses ?? '',
    formacao: central?.formacao ?? '',
    resumoProfissional: curriculo.resumoProfissional ?? '',
    competencias: curriculo.competencias.join(', '),
    servicos: (central?.servicos ?? []).join(', '),
    links: {
      whatsapp: central?.externalLinks.whatsapp ?? '',
      instagram: contatos.instagram ?? '',
      facebook: contatos.facebook ?? '',
      linkedin: contatos.linkedin ?? '',
      lattes: central?.externalLinks.lattes ?? '',
      site: central?.externalLinks.site ?? '',
    },
    central,
    curriculo,
    paginasVinculadas: (business?.activities ?? [])
      .filter((a) => a.memberId === member.id && isActiveActivity(a))
      .flatMap((a) => (a.pageId ? [a.pageId] : [])),
    curriculoBusiness: resume
      ? {
          id: resume.id,
          mostraPerfil: mostraPerfilPorPadrao(resume, settings?.blocks.profissional ?? false),
        }
      : null,
    situacaoProfissional: member.situacaoProfissional ?? '',
    origem: origemMaconica(member),
    grauIngresso: member.grauIngresso ?? null,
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
    grauDaSecretaria: grauDaSecretaria(jornadas),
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
