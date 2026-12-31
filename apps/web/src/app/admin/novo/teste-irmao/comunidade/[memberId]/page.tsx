import Link from '@/components/link';
import { hasPermission, resolvePublicationViewer } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { findSpouseFamilyPerson } from '@/lib/family-legacy/find-spouse-family-person';
import {
  PARTES_DO_PERFIL,
  dadosDoCadastro,
  lerParte,
  type ParteDoPerfil,
} from '@/lib/membership/partes-do-perfil';
import { ElosCard } from '@/modules/family-legacy/components/elos-card';
import { carregarElos } from '@/modules/family-legacy/lib/carregar-elos';
import { carregarParamaconicasEditor } from '@/modules/family-legacy/lib/carregar-paramaconicas-editor';
import { carregarSecoesDaFicha } from '@/modules/membership/components/secoes-da-ficha';
import { requireSession } from '@/lib/auth/require-session';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { card, linkAcaoClaro, safe, selo, vazio } from '../../etapa2-ui';
import type { EdicaoDoPerfil } from '../../perfil-edicao';
import { PERFIL_COMUNIDADE, PerfilIrmaoView, linkOuro } from '../../perfil-irmao-view';
import { MEU_PERFIL_PATH } from '@/lib/membership/portal-paths';
import {
  curriculoDoIrmao,
  perfilComCurriculo,
  unirCurriculo,
} from '@/lib/membership/curriculo-unico';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { carregarVinculosDoPerfil } from '../../perfil-vinculos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Perfil do Irmão · Portal do Irmão · Verdadeira Luz nº 06' };

// Perfil do outro Irmão no desenho aprovado em 18/12/2026. O desenho mora
// em perfil-irmao-view.tsx, compartilhado com o "Meu perfil".
export default async function PerfilIrmaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ memberId: string }>;
  searchParams: Promise<{ editar?: string; ver?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { memberId } = await params;
  const { editar, ver } = await searchParams;
  const container = createServerContainer();

  const [resultado, visitante, snap] = await Promise.all([
    safe(() => container.useCases.getPublicMemberProfile.execute(ctx, memberId)),
    findOwnMember(session),
    safe(() => getBusinessSnapshot(ctx.tenantId)),
  ]);
  const curriculo = curriculoDoIrmao(snap?.resumes, memberId);
  const perfil = resultado?.ok ? perfilComCurriculo(resultado.value, curriculo) : null;
  // Gestão no próprio perfil (30/12/2026, substitui o bloco "Dados do
  // cadastro" e a ficha separada): Secretário, Venerável e Administração
  // editam pela canetinha; o Tesoureiro consulta sem canetinha. Com
  // `?ver=irmaos` a tela fica exatamente como os outros Irmãos veem.
  const podeEditar = hasPermission(ctx, 'member:update');
  const comoIrmao = ver === 'irmaos';
  const member =
    perfil && !comoIrmao && (podeEditar || hasPermission(ctx, 'member:export'))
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
    verReservados: !!member,
    viewer: await resolvePublicationViewer(
      { memberRepository: container.repositories.member },
      ctx,
    ),
  });

  const cunhada = member
    ? await safe(() => findSpouseFamilyPerson(container, ctx.tenantId, memberId))
    : null;
  const cunhadaNome = cunhada?.nomeCompleto ?? member?.conjugeNome ?? null;

  let edicao: EdicaoDoPerfil | undefined;
  if (member) {
    const pedida = lerParte(editar);
    const aberta: ParteDoPerfil | null = podeEditar ? pedida : null;
    const [secao, elos, central] = await Promise.all([
      !aberta
        ? null
        : aberta === 'paramaconicas'
          ? carregarParamaconicasEditor(container, ctx, 'member', memberId)
          : carregarSecoesDaFicha({ session, container, member, partes: [aberta] }).then(
              (secoes) => (
                <>
                  <p className="m-0 text-[13px] text-[#43536b]">{secoes[0]?.ajuda}</p>
                  {secoes[0]?.conteudo}
                </>
              ),
            ),
      aberta === 'familia'
        ? safe(() =>
            carregarElos(container, ctx, {
              kind: 'member',
              id: memberId,
              nome: member.nomeCompleto,
              nascimento: member.dataNascimento,
            }),
          )
        : null,
      safe(() =>
        container.repositories.memberCentralProfile.findByMemberId(ctx.tenantId, memberId),
      ),
    ]);
    edicao = {
      quem: 'gestao',
      partes: podeEditar ? [...PARTES_DO_PERFIL] : [],
      aberta,
      editor: (
        <>
          {secao}
          {elos ? <ElosCard elos={elos} /> : null}
        </>
      ),
      dados: dadosDoCadastro(
        member,
        central && { ...central, ...unirCurriculo(central, curriculo) },
        { verObservacoes: podeEditar },
      ),
      extras: podeEditar
        ? {
            biografia: (
              <p className="m-0 text-[15px] text-[#5b6472]">
                {vinculos.biografiaHref ? (
                  <Link href={vinculos.biografiaHref} className={linkOuro}>
                    Publicada no site ›
                  </Link>
                ) : (
                  'Sem biografia publicada no site.'
                )}
              </p>
            ),
          }
        : undefined,
    };
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {comoIrmao ? (
        <p className="m-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d8c98f] bg-[#fbf7ec] px-4 py-3 text-sm font-bold text-[#0b1f3a]">
          É assim que os outros Irmãos veem este perfil.
          <Link
            href={visitante?.id === memberId ? MEU_PERFIL_PATH : `${PERFIL_COMUNIDADE}/${memberId}`}
            className={linkOuro}
          >
            Voltar à edição
          </Link>
        </p>
      ) : null}
      <PerfilIrmaoView
        perfil={perfil}
        memberId={memberId}
        tenantId={ctx.tenantId}
        snap={snap}
        visitante={visitante}
        vinculos={vinculos}
        edicao={edicao}
        administraBusiness={!comoIrmao && hasPermission(ctx, 'member:manage')}
        cunhada={
          cunhadaNome
            ? { id: cunhada?.id ?? null, nome: cunhadaNome, fotoUrl: cunhada?.fotoUrl ?? null }
            : null
        }
      />
    </div>
  );
}
