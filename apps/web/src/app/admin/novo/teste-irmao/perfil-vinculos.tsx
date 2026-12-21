import 'server-only';
import Link from '@/components/link';
import type { ReactNode } from 'react';
import { unstable_cache } from 'next/cache';
import {
  canViewPublicationInPortal,
  hasPermission,
  type AuthContext,
  type PublicationViewer,
} from '@vl6/domain';
import { createServerContainer, type ServerContainer } from '@vl6/infra';
import { MEMBER_TITLE_LABELS, type MemberTitleKey } from '@vl6/shared';
import { listarNoticiasPublicadas } from '@/lib/content/noticias-publicadas';
import { editorialHref } from '@/modules/content/lib/palavra-do-veneravel';
import { PersonPhotoGrid, type PersonPhoto } from '@/modules/archive/components/person-photo-grid';
import { RelationsSection } from '@/modules/archive/components/relations-section';
import { PublicationCardView } from '@/modules/member-publication/components/publication-card';
import {
  MINHAS_PUBLICACOES_PATH,
  NOVA_PUBLICACAO_PATH,
  carregarAutores,
  ordenarRecentes,
  toPublicationCard,
} from '@/modules/member-publication/lib/publication-view';

// Vínculos do Irmão no Perfil (pedido de Luís em 21/12/2026, "interligar as
// coisas"): fotos do Acervo em que está marcado, Constelação, Palavras que
// assinou, fotos que enviou, publicações, honrarias, paramaçônicas e a
// biografia do site. Tudo lido por referência, sem copiar dado.

const rotuloBloco = 'm-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]';
const texto = 'm-0 mt-2 text-[15px] leading-relaxed text-[#43536b]';
const linkOuro = 'font-extrabold text-[#8a6a1f] underline-offset-2 hover:underline';
const vazio = 'm-0 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function dataBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

/** Integrantes das paramaçônicas por Irmão, guardado por uma hora (cota do Firestore). */
const paramaconicasDaLoja = unstable_cache(
  async (
    tenantId: string,
  ): Promise<Record<string, { entidade: string; cargo: string | null }[]>> => {
    const c = createServerContainer();
    const entidades = await c.repositories.paramasonicEntity.listByTenant(tenantId);
    const mapa: Record<string, { entidade: string; cargo: string | null }[]> = {};
    await Promise.all(
      entidades
        .filter((e) => !e.deletedAt)
        .map(async (e) => {
          const membros = await c.repositories.paramasonicEntityMember.listByEntity(tenantId, e.id);
          for (const m of membros) {
            if (!m.memberId || m.deletedAt || m.situacao !== 'ativo') continue;
            (mapa[m.memberId] ??= []).push({ entidade: e.name, cargo: m.cargo });
          }
        }),
    );
    return mapa;
  },
  ['paramaconicas-por-irmao-v1'],
  { revalidate: 3600 },
);

export interface VinculosDoPerfil {
  honrarias: ReactNode;
  paramaconicas: ReactNode;
  memoria: ReactNode;
  publicacoes: ReactNode;
  nPublicacoes: number;
  nFotos: number;
  biografiaHref: string | null;
}

export async function carregarVinculosDoPerfil({
  container,
  ctx,
  memberId,
  nome,
  proprio,
  fotosAutorizadas,
  viewer,
}: {
  container: ServerContainer;
  ctx: AuthContext;
  memberId: string;
  nome: string;
  proprio: boolean;
  /** Memória fotográfica: o próprio Irmão sempre; os outros conforme a autorização dele. */
  fotosAutorizadas: boolean;
  viewer: PublicationViewer;
}): Promise<VinculosDoPerfil> {
  const tenantId = ctx.tenantId;
  const [midias, noticias, contribuicoes, publicacoes, honors, titles, biografia, paramaconicas] =
    await Promise.all([
      fotosAutorizadas && hasPermission(ctx, 'archiveMedia:read')
        ? safe(() =>
            container.repositories.archiveMedia.findByPessoaIdentificada(tenantId, memberId),
          )
        : null,
      safe(() => listarNoticiasPublicadas(tenantId)),
      safe(() => container.repositories.archiveContribution.listByMember(tenantId, memberId)),
      safe(() => container.repositories.memberPublication.listByMember(tenantId, memberId)),
      hasPermission(ctx, 'honor:read')
        ? safe(() => container.useCases.listHonors.execute(ctx, memberId))
        : null,
      hasPermission(ctx, 'honor:read')
        ? safe(() => container.useCases.listMemberTitles.execute(ctx, memberId))
        : null,
      safe(() => container.repositories.publicBiography.findByMemberId(tenantId, memberId)),
      safe(() => paramaconicasDaLoja(tenantId)),
    ]);

  // Fotos: só publicadas e nunca as de nível Administração (mesmo filtro da
  // memória fotográfica do caso de uso do perfil).
  const fotos: PersonPhoto[] = (midias ?? [])
    .filter(
      (m) =>
        !m.deletedAt &&
        m.mediaType === 'foto' &&
        m.publicacaoStatus === 'publicado' &&
        m.accessLevel !== 'administracao',
    )
    .map((m) => ({
      id: m.id,
      eventId: m.eventId,
      src: `/api/archive-media/${m.id}`,
      caption: m.caption ?? '',
    }));

  const palavras = (noticias ?? [])
    .filter((n) => n.palavraAssinanteMemberId === memberId)
    .slice(0, 6);
  const enviadas = (contribuicoes ?? []).filter((c) => c.moderacaoStatus === 'aprovada').length;

  const visiveis = (publicacoes ?? []).filter(
    (p) =>
      p.situacao === 'publicado' &&
      canViewPublicationInPortal(p, { ...viewer, podeModerar: false }),
  );
  const autores = await carregarAutores(container, visiveis);
  const cards = ordenarRecentes(visiveis.map((p) => toPublicationCard(p, autores)));

  const honrarias = (
    <div>
      <p className={rotuloBloco}>HONRARIAS E TÍTULOS</p>
      {(honors ?? []).length === 0 && (titles ?? []).length === 0 ? (
        <p className={texto}>Nenhuma honraria registrada.</p>
      ) : (
        <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
          {(honors ?? []).map((h) => (
            <li key={h.id}>
              {h.nomeOficial}
              {h.instituicaoConcedente ? `, ${h.instituicaoConcedente}` : ''}
              {h.data ? ` · ${dataBr(h.data)}` : ''}
            </li>
          ))}
          {(titles ?? []).map((t) => (
            <li key={t.id}>
              {t.titulo === 'outro'
                ? (t.tituloOutro ?? 'Título')
                : (MEMBER_TITLE_LABELS[t.titulo as MemberTitleKey] ?? t.titulo)}
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/admin/novo/teste-irmao/galeria-de-honra"
        className={`mt-2 inline-block text-sm ${linkOuro}`}
      >
        Abrir a Galeria de Honra ›
      </Link>
    </div>
  );

  const dele = paramaconicas?.[memberId] ?? [];
  const blocoParamaconicas =
    dele.length > 0 ? (
      <div>
        <p className={rotuloBloco}>PARAMAÇÔNICAS</p>
        <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
          {dele.map((p) => (
            <li key={`${p.entidade}-${p.cargo ?? ''}`}>
              {p.entidade}
              {p.cargo ? ` · ${p.cargo}` : ''}
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const temRelacoes = hasPermission(ctx, 'archiveRelation:read');
  const memoria = (
    <div className="grid gap-5">
      {!fotosAutorizadas ? (
        <p className={vazio}>Este Irmão preferiu não mostrar a memória fotográfica no perfil.</p>
      ) : fotos.length > 0 ? (
        <div>
          <p className={rotuloBloco}>FOTOS DO ACERVO EM QUE ESTÁ MARCADO</p>
          <PersonPhotoGrid photos={fotos} />
        </div>
      ) : (
        <p className={vazio}>
          Nenhuma foto do Acervo com {proprio ? 'você' : 'este Irmão'} marcado até agora.
        </p>
      )}
      {temRelacoes ? (
        <RelationsSection
          nodeTipo="member"
          nodeId={memberId}
          centerLabel={nome}
          centerKindLabel="Irmão"
          authContext={ctx}
          container={container}
        />
      ) : null}
      {palavras.length > 0 ? (
        <div>
          <p className={rotuloBloco}>PALAVRAS QUE ASSINOU</p>
          <ul className="m-0 mt-2 grid gap-1.5 pl-5 text-[15px]">
            {palavras.map((p) => (
              <li key={p.id}>
                <Link href={`/inicio${editorialHref(p)}`} className={linkOuro}>
                  {p.titulo}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {enviadas > 0 ? (
        <div>
          <p className={rotuloBloco}>FOTOS QUE ENVIOU AO ACERVO</p>
          <p className={texto}>
            {enviadas === 1 ? '1 contribuição aprovada' : `${enviadas} contribuições aprovadas`} na{' '}
            <Link href="/admin/novo/teste-irmao/memoria" className={linkOuro}>
              Memória da Loja
            </Link>
            .
          </p>
        </div>
      ) : null}
    </div>
  );

  const blocoPublicacoes = (
    <div className="grid gap-3">
      {cards.length === 0 ? (
        <p className={vazio}>
          {proprio ? 'Você ainda não publicou nada.' : 'Nenhuma publicação disponível para você.'}
        </p>
      ) : (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {cards.slice(0, 6).map((c) => (
            <PublicationCardView key={c.id} card={c} mostrarAutor={false} />
          ))}
        </div>
      )}
      {proprio ? (
        <p className="m-0 flex flex-wrap gap-4 text-sm">
          <Link href={NOVA_PUBLICACAO_PATH} className={linkOuro}>
            Nova publicação ›
          </Link>
          <Link href={MINHAS_PUBLICACOES_PATH} className={linkOuro}>
            Minhas publicações ›
          </Link>
        </p>
      ) : null}
    </div>
  );

  return {
    honrarias,
    paramaconicas: blocoParamaconicas,
    memoria,
    publicacoes: blocoPublicacoes,
    nPublicacoes: cards.length,
    nFotos: fotos.length,
    biografiaHref:
      biografia && biografia.situacaoPublicacao === 'publicado'
        ? `/inicio/ex-veneraveis/${biografia.slug}`
        : null,
  };
}
