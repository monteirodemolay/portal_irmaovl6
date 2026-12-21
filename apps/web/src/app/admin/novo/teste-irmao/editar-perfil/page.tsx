import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { PORTAL_IRMAO_BASE } from '@/lib/membership/portal-paths';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';
import { grauFilosoficoDasJornadas, isMestreInstalado } from '@vl6/domain';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import { loadLegadoEditorDTO } from '@/modules/family-legacy/lib/load-legado-editor';
import { EditarPerfilForm, type EditarPerfilDados } from './editar-perfil-form';
import { LegadoFamiliaEditor } from './legado-familia-editor';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Editar Perfil · Portal do Irmão' };

function iso(data: Date | null | undefined): string {
  if (!data) return '';
  const d = data instanceof Date ? data : new Date(data);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export default async function EditarPerfilPage() {
  const session = await requireSession();
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const member =
    (await container.repositories.member
      .findByUserId(tenantId, session.user.id)
      .catch(() => null)) ??
    (await container.repositories.member
      .findByUserId(tenantId, session.authContext.uid)
      .catch(() => null));

  if (!member) {
    return (
      <section className="rounded-3xl border border-[#e7dfca] bg-white/90 p-6">
        <h1 className="font-display text-2xl font-bold text-[#0b1f3a]">Editar Perfil</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#43536b]">
          Seu login ainda não está vinculado a um cadastro de Irmão. A Administração pode vincular
          no cadastro, sem apagar nada.
        </p>
        <Link
          href="/admin/novo/teste-irmao"
          className="mt-4 inline-block font-extrabold text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
        >
          Voltar ao Portal do Irmão
        </Link>
      </section>
    );
  }

  const [central, settings, cunhada, jornadas, honrarias, mestreInstalado, legado] =
    await Promise.all([
      container.repositories.memberCentralProfile
        .findByMemberId(tenantId, member.id)
        .catch(() => null),
      container.repositories.publicationSettings
        .findByMemberId(tenantId, member.id)
        .catch(() => null),
      findSpouseLink(container, tenantId, member.id).catch(() => null),
      container.repositories.philosophicalJourney
        .listByMemberId(tenantId, member.id)
        .catch(() => []),
      container.useCases.listHonors.execute(session.authContext, member.id).catch(() => null),
      isMestreInstalado(container.repositories.memberTitle, tenantId, member.id).catch(() => false),
      loadLegadoEditorDTO(container, session.authContext, member.id).catch(() => null),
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
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <header>
        <Link
          href="/admin/novo/teste-irmao"
          className="text-sm font-extrabold text-[#8a6d12] underline decoration-[#c9a227] decoration-2 underline-offset-4"
        >
          ← Portal do Irmão
        </Link>
        <h1 className="font-display m-0 mt-2 text-3xl font-bold text-[#0b1f3a]">Editar Perfil</h1>
        <p className="m-0 mt-1 text-[15px] leading-relaxed text-[#43536b]">
          Seus dados, atualizados por você, seção por seção. Campo vazio não aparece no perfil.
        </p>
        {mestreInstalado ? (
          <Link
            href={`${PORTAL_IRMAO_BASE}/biografia-publica`}
            className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[#d8c98f] bg-[#fbf7ec] px-4 py-3 text-[15px] font-extrabold text-[#0b1f3a] hover:border-[#c9a24a]"
          >
            <span>
              Biografia pública de Mestre Instalado
              <span className="block text-sm font-normal text-[#43536b]">
                O seu pop-up na Galeria de Ex-Veneráveis do site.
              </span>
            </span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </header>
      <EditarPerfilForm
        dados={dados}
        depoisDaFamilia={legado ? <LegadoFamiliaEditor legado={legado} /> : null}
      />
    </div>
  );
}
