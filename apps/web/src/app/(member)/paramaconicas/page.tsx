import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Paramaçônicas · Portal do Irmão VL6' };

import Link from '@/components/link';
import { hasPermission, resolveHeroPhoto } from '@vl6/domain';
import { FRATERNAL_AFFILIATION_LABELS, type FraternalAffiliationKind } from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import {
  ArchiveItemCard,
  ArrowLeft,
  EmptyState,
  FilterBar,
  Handshake,
  Lock,
  PageHero,
  ShieldCheck,
  Users,
} from '@vl6/ui';
import { PageHeroPhotoUpload } from '@/components/member/page-hero-photo-upload';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { ParamasonicEntityMembersBrowser } from '@/modules/family-legacy/components/paramasonic-entity-members-browser';

function buildHref(affiliationKind?: string): string {
  return affiliationKind
    ? `/paramaconicas?entidade=${encodeURIComponent(affiliationKind)}`
    : '/paramaconicas';
}

/**
 * Comunidade Paramaçônica VL6 — ponto único pra tudo relacionado a
 * organizações paramaçônicas (docs/architecture/12). Único conteúdo hoje:
 * "Vínculos Paramaçônicos" (`listParamasonicDirectory`) — Irmãos e
 * familiares com afiliação cadastrada a uma ordem paramaçônica (DeMolay,
 * Filhas de Jó etc.) — exige `familyLegacy:read`, que o papel `paramaconica`
 * deliberadamente não tem (exporia dados de família a um convidado
 * externo). Só aparece pra Irmãos/Administração.
 *
 * O Diretório de Irmãos da Loja NUNCA é duplicado aqui — já existe em
 * `/irmaos`, que é pra onde este espaço leva quem tem acesso a ele.
 */
export default async function ParamasonicCommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ entidade?: string }>;
}) {
  const [session, current, params] = await Promise.all([
    requireSession(),
    getCurrentTenant(),
    searchParams,
  ]);
  if (!current) return null;

  if (!hasPermission(session.authContext, 'paramasonicCommunity:read')) {
    return (
      <EmptyState
        icon={<Lock size={22} strokeWidth={1.75} />}
        title="Área Paramaçônica indisponível"
        description="Este conteúdo é restrito a pessoas previamente autorizadas pela Verdadeira Luz nº 06."
      />
    );
  }

  const container = createServerContainer();
  const canSeeVinculos = hasPermission(session.authContext, 'familyLegacy:read');
  const canSeeEntidades = hasPermission(session.authContext, 'paramasonicEntity:read');
  const canManageHeroPhoto = hasPermission(session.authContext, 'tenant:manage');
  const heroPhoto = resolveHeroPhoto(current.tenant, 'paramaconicas');

  const [vinculos, entidades, todosOsIntegrantes] = await Promise.all([
    canSeeVinculos
      ? container.useCases.listParamasonicDirectory.execute(session.authContext)
      : Promise.resolve([]),
    canSeeEntidades
      ? container.useCases.listParamasonicEntities.execute(session.authContext)
      : Promise.resolve([]),
    canSeeEntidades
      ? container.useCases.listAllParamasonicEntityMembers.execute(session.authContext)
      : Promise.resolve([]),
  ]);

  const entidadesPresentes = [
    ...new Set(vinculos.map((v) => v.affiliationKind)),
  ] as FraternalAffiliationKind[];
  const filterItems = entidadesPresentes.map((affiliationKind) => ({
    value: affiliationKind,
    label: FRATERNAL_AFFILIATION_LABELS[affiliationKind],
    href: buildHref(params.entidade === affiliationKind ? undefined : affiliationKind),
  }));
  const filteredVinculos = params.entidade
    ? vinculos.filter((v) => v.affiliationKind === params.entidade)
    : vinculos;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8">
      {hasPermission(session.authContext, 'memberDirectory:read') && (
        <Link
          href="/irmaos"
          className="border-border bg-surface hover:border-primary hover:text-primary flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors"
        >
          <ArrowLeft size={16} />
          Voltar à Comunidade VL6
        </Link>
      )}

      <PageHero
        kicker="Família Maçônica"
        kickerIcon={<Handshake size={16} />}
        title="Comunidade Paramaçônica VL6"
        description="Um espaço de aproximação entre a Verdadeira Luz nº 06 e as organizações irmãs, liberado de forma gradual e responsável pela Administração da Loja."
        photoUrl={heroPhoto?.url}
        photoPosicao={heroPhoto?.posicao}
        actions={
          canManageHeroPhoto && (
            <PageHeroPhotoUpload
              pageKey="paramaconicas"
              path="/paramaconicas"
              hasPhoto={Boolean(heroPhoto)}
              initialPosicao={heroPhoto?.posicao ?? 50}
            />
          )
        }
      />

      <section className="grid gap-3 md:grid-cols-3">
        <div className="border-border bg-surface rounded-xl border p-4">
          <ShieldCheck className="text-accent" size={20} />
          <h2 className="font-display mt-2 font-semibold">Acesso protegido</h2>
          <p className="text-muted mt-1 text-sm">Cada conta recebe somente as áreas autorizadas.</p>
        </div>
        <div className="border-border bg-surface rounded-xl border p-4">
          <Users className="text-accent" size={20} />
          <h2 className="font-display mt-2 font-semibold">Vínculos institucionais</h2>
          <p className="text-muted mt-1 text-sm">
            Irmãos e familiares vinculados a organizações irmãs da Loja.
          </p>
        </div>
        <div className="border-border bg-surface rounded-xl border p-4">
          <Handshake className="text-accent" size={20} />
          <h2 className="font-display mt-2 font-semibold">Integração gradual</h2>
          <p className="text-muted mt-1 text-sm">
            Novos conteúdos serão liberados conforme a necessidade.
          </p>
        </div>
      </section>

      {canSeeEntidades && entidades.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <span className="text-accent text-xs font-semibold uppercase tracking-wide">
              Organizações irmãs
            </span>
            <h2 className="font-display text-2xl font-semibold">Entidades Paramaçônicas</h2>
            <p className="text-muted mt-1 text-sm">
              Cada organização tem página própria, com dados institucionais e a lista completa dos
              seus integrantes.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {entidades.map((entidade) => (
              <ArchiveItemCard
                key={entidade.id}
                href={`/paramaconicas/${entidade.id}`}
                kindLabel={FRATERNAL_AFFILIATION_LABELS[entidade.kind]}
                icon={<Handshake size={14} strokeWidth={1.75} className="shrink-0" />}
                titulo={entidade.shortName}
                descricao={entidade.name}
                linkComponent={Link}
              />
            ))}
          </div>
        </section>
      )}

      {canSeeEntidades && todosOsIntegrantes.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <span className="text-accent text-xs font-semibold uppercase tracking-wide">
              Organizações irmãs
            </span>
            <h2 className="font-display text-2xl font-semibold">
              Membros das Entidades Paramaçônicas
            </h2>
            <p className="text-muted mt-1 text-sm">
              Todos os integrantes cadastrados nas entidades acima, segmentados por categoria e
              filtráveis por entidade, categoria e situação.
            </p>
          </div>
          <ParamasonicEntityMembersBrowser
            showEntidadeColumn
            members={todosOsIntegrantes.map((m) => ({
              id: m.id,
              nomeCompleto: m.nomeCompleto,
              memberId: m.memberId,
              cargo: m.cargo,
              categoria: m.categoria,
              situacao: m.situacao,
              entidadeNome: m.entityShortName,
              entidadeHref: `/paramaconicas/${m.entityId}`,
            }))}
          />
        </section>
      )}

      {canSeeVinculos ? (
        <section className="flex flex-col gap-4">
          <div>
            <span className="text-accent text-xs font-semibold uppercase tracking-wide">
              Família e Legado
            </span>
            <h2 className="font-display text-2xl font-semibold">Vínculos Paramaçônicos</h2>
            <p className="text-muted mt-1 text-sm">
              Irmãos e familiares vinculados a ordens paramaçônicas — DeMolay, Filhas de Jó, Estrela
              do Oriente, Arco-Íris, Fraternidade Feminina e demais organizações irmãs da Loja.
              Visível apenas para Irmãos e Administração.
            </p>
          </div>

          {filterItems.length > 0 && (
            <FilterBar
              items={filterItems}
              activeValue={params.entidade}
              ariaLabel="Filtrar por entidade paramaçônica"
              linkComponent={Link}
            />
          )}

          {filteredVinculos.length === 0 ? (
            <EmptyState
              icon={<Handshake size={22} strokeWidth={1.75} />}
              title="Nenhum vínculo paramaçônico cadastrado ainda"
              description="Vínculos com DeMolay, Filhas de Jó, Estrela do Oriente, Fraternidade Feminina e outras organizações irmãs aparecerão aqui assim que forem cadastrados em Família e Legado."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredVinculos.map((entry) => {
                const descricaoPartes = [
                  entry.unidadeNome,
                  entry.organizacaoNome,
                  [entry.cidade, entry.estado].filter(Boolean).join(' - '),
                ].filter(Boolean);
                const descricao = descricaoPartes.length > 0 ? descricaoPartes.join(' · ') : null;
                const icon = <Handshake size={14} strokeWidth={1.75} className="shrink-0" />;

                return entry.personKind === 'member' ? (
                  <ArchiveItemCard
                    key={entry.recordId}
                    href={`/irmaos/${entry.personId}#trajetoria`}
                    kindLabel={FRATERNAL_AFFILIATION_LABELS[entry.affiliationKind]}
                    icon={icon}
                    titulo={entry.nomeCompleto}
                    descricao={descricao}
                    linkComponent={Link}
                  />
                ) : (
                  <div
                    key={entry.recordId}
                    className="border-border rounded-lg border p-4 text-left"
                  >
                    <div className="text-accent flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                      {icon}
                      {FRATERNAL_AFFILIATION_LABELS[entry.affiliationKind]}
                    </div>
                    <h3 className="font-display mt-2 line-clamp-2 font-semibold">
                      {entry.nomeCompleto}
                    </h3>
                    {descricao && (
                      <p className="text-muted mt-1 line-clamp-2 text-xs leading-5">{descricao}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <EmptyState
          icon={<Handshake size={22} strokeWidth={1.75} />}
          title="Novos conteúdos em breve"
          description="Esta área está sendo liberada de forma gradual pela Administração da Verdadeira Luz nº 06. Volte em breve para conhecer as organizações irmãs da Loja."
        />
      )}
    </div>
  );
}
