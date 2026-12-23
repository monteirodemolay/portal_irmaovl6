import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { loadCadeirasDaGestao } from '@/modules/archive/lib/memoria-loaders';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { FotoIrmao } from '../../foto-irmao';
import {
  card,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  texto,
  titulo,
  vazio,
} from '../../etapa2-ui';
import { CabecalhoPorta } from '../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Pessoas · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

const FILTROS = [
  { chave: 'destaque', rotulo: 'Em destaque' },
  { chave: 'todos', rotulo: 'Todos de A a Z' },
  { chave: 'ativos', rotulo: 'Ativos' },
  { chave: 'ex-veneraveis', rotulo: 'Ex-Veneráveis' },
  { chave: 'in-memoriam', rotulo: 'In Memoriam' },
] as const;

// Pessoas da Memória (fase 2, 21/12/2026): administração atual e os
// Irmãos de A a Z pelo mesmo caso de uso da Comunidade, que só entrega o
// que cada Irmão deixou visível. Cada nome abre o Perfil.
// Revisão de 23/12/2026: a lista completa já existe na Comunidade, então a
// entrada da Memória abre "Em destaque" (administração atual e In Memoriam)
// e a lista de A a Z fica no filtro Todos ou na busca, sem repetir a
// Comunidade logo de cara.
export default async function MemoriaPessoasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const termo = params.q?.trim() || undefined;
  const escolhido = FILTROS.find((f) => f.chave === params.filtro)?.chave ?? 'destaque';
  // Buscar um nome em "Em destaque" procura entre todos.
  const filtro = escolhido === 'destaque' && termo ? 'todos' : escolhido;
  const emDestaque = filtro === 'destaque';
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'memberDirectory:read');
  const podeGestoes = hasPermission(ctx, 'boardTerm:read');

  const [resultado, gestaoAtual, gestoes] = await Promise.all([
    podeLer
      ? safe(() =>
          container.useCases.searchDirectory.execute(ctx, {
            termo,
            situacao:
              filtro === 'in-memoriam' ? 'falecido' : filtro === 'ativos' ? 'ativo' : undefined,
          }),
        )
      : Promise.resolve(null),
    podeGestoes ? safe(() => container.repositories.boardTerm.findActive(ctx.tenantId)) : null,
    podeGestoes && filtro === 'ex-veneraveis'
      ? safe(() => container.repositories.boardTerm.listByTenant(ctx.tenantId))
      : Promise.resolve(null),
  ]);
  const cadeiras =
    gestaoAtual && emDestaque
      ? ((await safe(() => loadCadeirasDaGestao(container, gestaoAtual))) ?? [])
      : [];

  let irmaos = resultado?.ok ? resultado.value.items : [];
  if (filtro === 'ex-veneraveis') {
    const atribuicoes = await Promise.all(
      (gestoes ?? []).map((g) =>
        safe(() =>
          container.repositories.boardPositionAssignment.findByGestaoAndCargo(
            g.id,
            'veneravel_mestre',
          ),
        ),
      ),
    );
    const ids = new Set(atribuicoes.filter(Boolean).map((a) => a!.memberId));
    irmaos = irmaos.filter((i) => ids.has(i.memberId));
  }
  irmaos = [...irmaos].sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR'));
  const emMemoria = emDestaque ? irmaos.filter((i) => i.situacao === 'falecido') : [];
  const base = `${MEMORIA_BASE}/pessoas`;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Pessoas"
        descricao="Os Irmãos que fazem e fizeram a história da Loja. Toque em um nome para abrir o Perfil, com cargos, eventos e o Legado da família."
      >
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar pelo nome"
            aria-label="Buscar Irmão"
            className="min-h-11 min-w-[12rem] flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro !== 'destaque' && filtro !== 'todos' ? (
            <input type="hidden" name="filtro" value={filtro} />
          ) : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <Link
              key={f.chave}
              href={`${base}${f.chave === 'destaque' ? '' : `?filtro=${f.chave}`}${termo && f.chave !== 'destaque' ? `&q=${encodeURIComponent(termo)}` : ''}`}
              aria-current={filtro === f.chave ? 'page' : undefined}
              className={filtro === f.chave ? linkAtivo : linkAcao}
            >
              {f.rotulo}
            </Link>
          ))}
        </p>
      </CabecalhoPorta>

      {cadeiras.length && gestaoAtual ? (
        <section className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={titulo}>Administração atual · {gestaoAtual.nome}</h2>
            <Link
              href={`${MEMORIA_BASE}/gestoes/${gestaoAtual.id}`}
              className="text-sm font-extrabold text-[#8a6d12] hover:underline"
            >
              Ver gestão
            </Link>
          </div>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cadeiras.slice(0, 6).map((c) => (
              <Link
                key={`${c.cargo}-${c.memberId}`}
                href={`/admin/novo/teste-irmao/comunidade/${c.memberId}`}
                className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white p-3 hover:border-[#c9a54a]"
              >
                <FotoIrmao fotoUrl={c.fotoUrl} nome={c.nome} tamanho="pequena" />
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
                    {c.rotulo}
                  </span>
                  <strong className="block text-[#0b1f3a]">{c.nome}</strong>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {emDestaque && podeLer ? (
        <>
          {emMemoria.length ? (
            <section className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={titulo}>In Memoriam</h2>
                <Link
                  href={`${base}?filtro=in-memoriam`}
                  className="text-sm font-extrabold text-[#8a6d12] hover:underline"
                >
                  Ver todos
                </Link>
              </div>
              <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {emMemoria.slice(0, 6).map((irmao) => (
                  <CartaoIrmao key={irmao.memberId} irmao={irmao} />
                ))}
              </div>
            </section>
          ) : null}
          <section className={card}>
            <h2 className={titulo}>Todos os Irmãos</h2>
            <p className={texto}>
              São {irmaos.length} Irmãos na lista. Busque pelo nome acima, abra a lista de A a Z ou
              veja os Ex-Veneráveis.
            </p>
            <p className="m-0 mt-4 flex flex-wrap gap-2">
              <Link href={`${base}?filtro=todos`} className={linkAcao}>
                Todos de A a Z
              </Link>
              <Link href={`${base}?filtro=ex-veneraveis`} className={linkAcao}>
                Ex-Veneráveis
              </Link>
            </p>
          </section>
        </>
      ) : !podeLer ? (
        <section className={card}>
          <p className={vazio}>A lista de Irmãos não está liberada para o seu acesso.</p>
        </section>
      ) : irmaos.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            Nenhum Irmão encontrado neste recorte. Confira a busca ou volte para Em destaque.
          </p>
        </section>
      ) : (
        <section className={card}>
          <h2 className={titulo}>
            {filtro === 'ex-veneraveis'
              ? 'Ex-Veneráveis'
              : filtro === 'in-memoriam'
                ? 'In Memoriam'
                : filtro === 'ativos'
                  ? 'Irmãos ativos'
                  : 'Irmãos de A a Z'}
          </h2>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {irmaos.map((irmao) => (
              <CartaoIrmao key={irmao.memberId} irmao={irmao} />
            ))}
          </div>
          <p className={texto}>Só aparece aqui o que cada Irmão já deixa ver no Perfil.</p>
        </section>
      )}
    </div>
  );
}

function CartaoIrmao({
  irmao,
}: {
  irmao: {
    memberId: string;
    nomeCompleto: string;
    fotoUrl: string | null;
    situacao: string;
    cargoAtual: string | null;
    grau: keyof typeof MEMBER_DEGREE_LABELS;
  };
}) {
  return (
    <Link
      href={`/admin/novo/teste-irmao/comunidade/${irmao.memberId}`}
      className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white p-3 hover:border-[#c9a54a]"
    >
      <FotoIrmao fotoUrl={irmao.fotoUrl} nome={irmao.nomeCompleto} tamanho="pequena" />
      <span className="min-w-0">
        <strong className="block leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
          {irmao.nomeCompleto}
        </strong>
        <span className="block text-sm text-[#43536b]">
          {irmao.situacao === 'falecido'
            ? 'In Memoriam'
            : (irmao.cargoAtual ?? MEMBER_DEGREE_LABELS[irmao.grau])}
        </span>
      </span>
    </Link>
  );
}
