import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { findSpouseFamilyPerson } from '@/lib/family-legacy/find-spouse-family-person';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { grauFilosoficoValido } from '@/lib/membership/graus-filosoficos';
import { FotoIrmao } from '../foto-irmao';
import { PerfilIrmaoView, linkOuro } from '../perfil-irmao-view';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import {
  curriculoDoIrmao,
  perfilComCurriculo,
  unirCurriculo,
} from '@/lib/membership/curriculo-unico';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { resolvePublicationViewer } from '@vl6/domain';
import { PORTAL_IRMAO_BASE } from '@/lib/membership/portal-paths';
import {
  PARTES_DO_PERFIL,
  dadosDoCadastro,
  lerParte,
  type ParteDoPerfil,
} from '@/lib/membership/partes-do-perfil';
import { ElosCard } from '@/modules/family-legacy/components/elos-card';
import { carregarElos } from '@/modules/family-legacy/lib/carregar-elos';
import { carregarParamaconicasEditor } from '@/modules/family-legacy/lib/carregar-paramaconicas-editor';
import { carregarEditorProprio } from '../editar-perfil/carregar-editor-proprio';
import type { EdicaoDoPerfil } from '../perfil-edicao';
import { carregarVinculosDoPerfil } from '../perfil-vinculos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meu perfil · Portal do Irmão · Verdadeira Luz nº 06' };

// Meu perfil no mesmo desenho do perfil visto pelos demais Irmãos (Luís,
// 19/12/2026: "as telas têm que ser compatíveis"). Cada informação aparece
// uma única vez, com uma só porta de edição. Só o próprio Irmão vê o
// aniversário com o ano, as honrarias, a memória fotográfica e o resumo
// do que está liberado aos demais.

const texto = 'm-0 mt-2 text-[15px] leading-relaxed text-[#43536b]';

function dataBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    // Data civil: o dia gravado vale sem fuso (cadastros antigos guardam
    // meia-noite UTC, que no fuso de Brasília cairia no dia anterior).
    timeZone: 'UTC',
  }).format(d);
}

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

export default async function MeuPerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const tenantId = ctx.tenantId;
  const container = createServerContainer();

  const member = await findOwnMember(session);

  if (!member) {
    return (
      <section className="rounded-3xl border border-[#e7dfca] bg-white/90 p-5">
        <h1 className="font-display m-0 text-2xl text-[#0b1f3a]">Meu perfil</h1>
        <p className={texto}>
          Seu acesso ainda não está vinculado a um cadastro de Irmão. Procure a Secretaria da Loja.
        </p>
      </section>
    );
  }

  const [profileResult, snap, titles, cunhada] = await Promise.all([
    hasPermission(ctx, 'memberDirectory:read')
      ? safe(() => container.useCases.getPublicMemberProfile.execute(ctx, member.id))
      : Promise.resolve(null),
    safe(() => getBusinessSnapshot(tenantId)),
    safe(() => container.useCases.listMemberTitles.execute(ctx, member.id)),
    safe(() => findSpouseFamilyPerson(container, tenantId, member.id)),
  ]);

  const curriculo = curriculoDoIrmao(snap?.resumes, member.id);
  const profile = profileResult?.ok ? perfilComCurriculo(profileResult.value, curriculo) : null;
  const nome = profile?.nomeCompleto ?? member.nomeCompleto;
  const grau = MEMBER_DEGREE_LABELS[member.grau];
  // Vale o grau lançado pela Secretaria nas Jornadas (já no perfil); sem
  // lançamento, o que o Irmão informou (decisão de 20/12/2026).
  const grauFilosofico =
    profile?.grauFilosofico ??
    (member.grau === 'mestre' &&
    member.mostrarGrauFilosofico &&
    grauFilosoficoValido(member.grauFilosofico ?? null)
      ? member.grauFilosofico
      : null);
  const cunhadaNome = cunhada?.nomeCompleto ?? profile?.conjuge?.nome ?? member.conjugeNome ?? null;
  const cunhadaFoto = cunhada?.fotoUrl ?? null;
  const contatos = [
    profile?.contatos?.whatsapp ? 'WhatsApp' : null,
    profile?.contatos?.telefone ? 'Telefone' : null,
    profile?.contatos?.email ? 'E-mail' : null,
    profile?.redes?.instagram ? 'Instagram' : null,
    profile?.redes?.facebook ? 'Facebook' : null,
    profile?.redes?.linkedin ? 'LinkedIn' : null,
  ].filter((linha): linha is string => Boolean(linha));
  // Aniversário do próprio Irmão, com o ano (pedido de Luís, 18/12/2026).
  // Na tela dos outros Irmãos a regra de autorização continua valendo.
  const MESES = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  // Muitos cadastros vieram só com dia e mês (aniversarioDia/Mes): mostra
  // o que existe e pede o ano no Editar perfil.
  const soDiaMes =
    !member.dataNascimento && member.aniversarioDia && member.aniversarioMes
      ? `${member.aniversarioDia} de ${MESES[member.aniversarioMes - 1] ?? ''}`
      : null;
  const nascimento = dataBr(member.dataNascimento) ?? soDiaMes;
  const idade = (() => {
    if (!member.dataNascimento) return null;
    const n = new Date(member.dataNascimento);
    if (Number.isNaN(n.getTime())) return null;
    const agora = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
      new Date(),
    );
    const [ha, hm, hd] = agora.split('-').map(Number) as [number, number, number];
    let anos = ha - n.getUTCFullYear();
    if (hm - 1 < n.getUTCMonth() || (hm - 1 === n.getUTCMonth() && hd < n.getUTCDate())) anos -= 1;
    return anos >= 0 && anos < 130 ? anos : null;
  })();

  const aniversario = nascimento ? (
    <p className="m-0 mt-1 text-sm text-[#43536b] md:text-[15px]">
      Aniversário: {nascimento}
      {idade !== null ? ` · ${idade} anos` : ''}
      {soDiaMes ? (
        <>
          {' · '}
          <Link href="?editar=pessoais" scroll={false} className={linkOuro}>
            informar o ano
          </Link>
        </>
      ) : null}
    </p>
  ) : (
    <p className="m-0 mt-1 text-sm text-[#687386]">
      Aniversário não informado.{' '}
      <Link href="?editar=pessoais" scroll={false} className={linkOuro}>
        Informar
      </Link>
    </p>
  );

  const privacidade = (
    <p className="m-0 text-[15px] leading-relaxed text-[#2a3a52]">
      {contatos.length > 0 ? (
        <>
          Os outros Irmãos veem: <strong>{contatos.join(', ')}</strong>.
        </>
      ) : (
        'Os outros Irmãos não veem nenhum contato seu.'
      )}{' '}
      <Link href="?editar=privacidade" scroll={false} className={linkOuro}>
        Ajustar ›
      </Link>
    </p>
  );

  const vinculos = profile
    ? await carregarVinculosDoPerfil({
        container,
        ctx,
        memberId: member.id,
        nome,
        proprio: true,
        fotosAutorizadas: true,
        verReservados: true,
        viewer: await resolvePublicationViewer(
          { memberRepository: container.repositories.member },
          ctx,
        ),
      })
    : undefined;

  if (!profile) {
    // Sem acesso à Comunidade não há perfil para mostrar: abre o cabeçalho e
    // o formulário inteiro, na mesma tela.
    return (
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <section className="flex min-w-0 flex-col items-center gap-2 rounded-3xl border border-[#e7dfca] bg-white/90 px-4 py-6 text-center">
          <FotoIrmao fotoUrl={member.fotoUrl} nome={nome} tamanho="redonda" />
          <h1 className="font-display m-0 text-[26px] font-bold leading-tight text-[#0b1f3a]">
            Ir∴ {nome}
          </h1>
          <p className="m-0 text-sm font-bold text-[#43536b]">
            {grauFilosofico ? `Mestre Maçom · ${grauFilosofico}º grau` : grau}
          </p>
          {aniversario}
        </section>
        {await carregarEditorProprio({ session, container, member })}
      </div>
    );
  }

  const mestreInstalado = (titles ?? []).some((t) => t.titulo === 'mestre_instalado');
  const partes: ParteDoPerfil[] = PARTES_DO_PERFIL.filter(
    (p) => p !== 'administracao' && p !== 'biografia',
  );
  const pedida = lerParte((await searchParams).editar);
  const aberta = pedida && partes.includes(pedida) ? pedida : null;
  const [formulario, elos, central] = await Promise.all([
    !aberta
      ? null
      : aberta === 'paramaconicas'
        ? carregarParamaconicasEditor(container, ctx, 'member', member.id)
        : carregarEditorProprio({ session, container, member, parte: aberta }),
    aberta === 'familia'
      ? safe(() =>
          carregarElos(container, ctx, {
            kind: 'member',
            id: member.id,
            nome: member.nomeCompleto,
            nascimento: member.dataNascimento,
          }),
        )
      : null,
    safe(() => container.repositories.memberCentralProfile.findByMemberId(tenantId, member.id)),
  ]);
  const { administracao: _soGestao, ...dados } = dadosDoCadastro(
    member,
    central && { ...central, ...unirCurriculo(central, curriculo) },
  );
  const edicao: EdicaoDoPerfil = {
    quem: 'proprio',
    partes,
    aberta,
    editor: (
      <>
        {formulario}
        {elos ? <ElosCard elos={elos} /> : null}
      </>
    ),
    dados,
    extras: mestreInstalado
      ? {
          biografia: (
            <Link
              href={`${PORTAL_IRMAO_BASE}/biografia-publica`}
              className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[#d8c98f] bg-[#fbf7ec] px-4 py-3 text-[15px] font-extrabold text-[#0b1f3a] no-underline hover:border-[#c9a24a]"
            >
              Escrever a biografia de Mestre Instalado
              <span aria-hidden="true">›</span>
            </Link>
          ),
        }
      : undefined,
  };

  return (
    <PerfilIrmaoView
      perfil={profile}
      memberId={member.id}
      tenantId={tenantId}
      snap={snap}
      visitante={null}
      vinculos={vinculos}
      edicao={edicao}
      cunhada={
        cunhadaNome ? { id: cunhada?.id ?? null, nome: cunhadaNome, fotoUrl: cunhadaFoto } : null
      }
      proprio={{ aniversario, privacidade }}
    />
  );
}
