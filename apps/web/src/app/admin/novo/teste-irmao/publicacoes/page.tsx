import Link from '@/components/link';
import {
  PUBLICATION_TYPE_LABELS,
  canViewPublicationInPortal,
  resolvePublicationViewer,
  type PublicationType,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { normalizeForSearch } from '@vl6/shared';
import { PublicationCardView } from '@/modules/member-publication/components/publication-card';
import { publicacoesDaLoja } from '@/modules/member-publication/lib/publicacoes-da-loja';
import {
  MINHAS_PUBLICACOES_PATH,
  NOVA_PUBLICACAO_PATH,
  PUBLICACOES_PATH,
  carregarAutores,
  ordenarRecentes,
  toPublicationCard,
} from '@/modules/member-publication/lib/publication-view';
import { AbasEtapas } from '../etapas-ui';
import {
  card,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicações · Portal do Irmão · Verdadeira Luz nº 06' };

const ESTANTES = [
  { chave: '', rotulo: 'Todas' },
  { chave: 'maconico', rotulo: 'Conhecimento maçônico' },
  { chave: 'geral', rotulo: 'Conhecimento geral' },
] as const;

function link(params: { estante?: string; tipo?: string; q?: string }): string {
  const sp = new URLSearchParams();
  if (params.estante) sp.set('estante', params.estante);
  if (params.tipo) sp.set('tipo', params.tipo);
  if (params.q) sp.set('q', params.q);
  const qs = sp.toString();
  return qs ? `${PUBLICACOES_PATH}?${qs}` : PUBLICACOES_PATH;
}

// Estantes das Publicações dos Irmãos (prévia aprovada por Luís em
// 21/12/2026). O grau de quem vê vem do cadastro, lido no servidor.
export default async function PublicacoesPage({
  searchParams,
}: {
  searchParams: Promise<{ estante?: string; tipo?: string; q?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const container = createServerContainer();
  const [viewer, todas] = await Promise.all([
    resolvePublicationViewer({ memberRepository: container.repositories.member }, ctx),
    safe(() => publicacoesDaLoja(ctx.tenantId)),
  ]);
  const estante = params.estante === 'maconico' || params.estante === 'geral' ? params.estante : '';
  const tipo =
    params.tipo && params.tipo in PUBLICATION_TYPE_LABELS ? (params.tipo as PublicationType) : '';
  const termo = normalizeForSearch(params.q ?? '');

  const visiveis = (todas ?? []).filter(
    (p) =>
      p.situacao === 'publicado' &&
      canViewPublicationInPortal(p, { ...viewer, podeModerar: false }),
  );
  const autores = await carregarAutores(container, visiveis);
  const cards = ordenarRecentes(visiveis.map((p) => toPublicationCard(p, autores)));
  const filtrados = cards.filter((c) => {
    if (estante && c.estante !== estante) return false;
    if (tipo && c.tipo !== tipo) return false;
    if (!termo) return true;
    const alvo = normalizeForSearch(
      [c.titulo, c.subtitulo ?? '', c.etiquetas.join(' '), ...c.autores.map((a) => a.nome)].join(
        ' ',
      ),
    );
    return alvo.includes(termo);
  });

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <AbasEtapas ativa={PUBLICACOES_PATH} />
      <section className={card}>
        <span className={selo}>Estudo e memória</span>
        <h1 className={`${titulo} mt-3`}>Publicações</h1>
        <p className={texto}>
          Artigos, peças de arquitetura, estudos, poemas e outras produções dos Irmãos da Loja. Cada
          Irmão vê só o que o grau dele permite.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={NOVA_PUBLICACAO_PATH} className={linkPrimario}>
            Nova publicação
          </Link>
          <Link href={MINHAS_PUBLICACOES_PATH} className={linkAcao}>
            Minhas publicações
          </Link>
        </div>
      </section>

      <section className={card}>
        <nav aria-label="Estantes" className="flex flex-wrap gap-2">
          {ESTANTES.map((e) => (
            <Link
              key={e.chave || 'todas'}
              href={link({ estante: e.chave, tipo, q: params.q })}
              aria-current={estante === e.chave ? 'page' : undefined}
              className={estante === e.chave ? linkAtivo : linkAcao}
            >
              {e.rotulo}
            </Link>
          ))}
        </nav>
        <form action={PUBLICACOES_PATH} className="mt-4 flex flex-wrap items-end gap-3">
          {estante ? <input type="hidden" name="estante" value={estante} /> : null}
          <label className="flex flex-col gap-1 text-sm font-bold text-[#0b1f3a]">
            Tipo
            <select
              name="tipo"
              defaultValue={tipo}
              className="min-h-11 rounded-xl border border-[#e4dcc6] bg-white px-3 font-normal"
            >
              <option value="">Todos</option>
              {Object.entries(PUBLICATION_TYPE_LABELS).map(([chave, nome]) => (
                <option key={chave} value={chave}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1 text-sm font-bold text-[#0b1f3a]">
            Buscar
            <input
              type="search"
              name="q"
              defaultValue={params.q ?? ''}
              placeholder="Título, autor ou tema"
              className="min-h-11 w-full min-w-0 rounded-xl border border-[#e4dcc6] px-3 font-normal"
            />
          </label>
          <button type="submit" className={linkAcao}>
            Filtrar
          </button>
        </form>
        <p className="m-0 mt-4 text-sm text-[#5b6472]">
          {filtrados.length === 1 ? '1 publicação' : `${filtrados.length} publicações`}
        </p>
        {filtrados.length === 0 ? (
          <p className={vazio}>
            {cards.length === 0
              ? 'Ainda não há publicações. Que tal ser o primeiro a compartilhar um trabalho?'
              : 'Nada encontrado com esses filtros.'}
          </p>
        ) : (
          <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtrados.map((c) => (
              <PublicationCardView key={c.id} card={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
