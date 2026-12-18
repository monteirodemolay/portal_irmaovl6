import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { FotoIrmao } from '../foto-irmao';
import { AbasEtapa2, card, linkAcao, safe, selo, texto, titulo, vazio } from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Comunidade · Portal do Irmão · Verdadeira Luz nº 06' };

// Comunidade VL6 no clone: Irmãos reais do Banco de Dados, pelo caso de uso
// do Diretório já existente, que só entrega o bloco voluntário autorizado.
// Contato oculto nunca aparece na busca. In Memoriam encontrável.
const FILTROS = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'gestao', rotulo: 'Gestão vigente' },
  { chave: 'ex-veneraveis', rotulo: 'Ex-Veneráveis' },
  { chave: 'in-memoriam', rotulo: 'In Memoriam' },
] as const;

export default async function ComunidadeIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const filtro = FILTROS.some((f) => f.chave === params.filtro) ? params.filtro! : 'todos';
  const termo = params.q?.trim() || undefined;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'memberDirectory:read');

  const resultado = podeLer
    ? await safe(() =>
        container.useCases.searchDirectory.execute(ctx, {
          termo,
          situacao: filtro === 'in-memoriam' ? 'falecido' : undefined,
        }),
      )
    : null;
  let irmaos = resultado?.ok ? resultado.value.items : [];

  if (filtro === 'gestao') {
    irmaos = irmaos.filter((irmao) => irmao.cargoAtual);
  }
  if (filtro === 'ex-veneraveis') {
    const gestoes = (await safe(() => container.repositories.boardTerm.listByTenant(ctx.tenantId))) ?? [];
    const atribuicoes = await Promise.all(
      gestoes.map((gestao) =>
        safe(() =>
          container.repositories.boardPositionAssignment.findByGestaoAndCargo(
            gestao.id,
            'veneravel_mestre',
          ),
        ),
      ),
    );
    const ids = new Set(atribuicoes.filter(Boolean).map((a) => a!.memberId));
    irmaos = irmaos.filter((irmao) => ids.has(irmao.memberId));
  }

  irmaos = [...irmaos].sort((a, b) => {
    const peso = (i: (typeof irmaos)[number]) =>
      i.cargoAtual?.includes('Venerável') ? 0 : i.cargoAtual ? 1 : i.situacao === 'falecido' ? 3 : 2;
    return peso(a) - peso(b) || a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR');
  });

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Pessoas e vínculos</span>
        <h1 className={`${titulo} mt-3`}>Comunidade VL6</h1>
        <p className={texto}>
          Irmãos, cargos, vínculos e memória em um só lugar. Contato somente
          quando o Irmão autorizar.
        </p>
        <div className="mt-4">
          <AbasEtapa2 ativa="/admin/novo/teste-irmao/comunidade" />
        </div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo ?? ''}
            placeholder="Buscar Irmão, profissão ou empresa autorizada"
            aria-label="Buscar na Comunidade"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro !== 'todos' ? <input type="hidden" name="filtro" value={filtro} /> : null}
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-[#f3d98b]"
          >
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <Link
              key={f.chave}
              href={`/admin/novo/teste-irmao/comunidade?filtro=${f.chave}${termo ? `&q=${encodeURIComponent(termo)}` : ''}`}
              aria-current={filtro === f.chave ? 'page' : undefined}
              className={
                filtro === f.chave
                  ? 'inline-flex min-h-10 items-center rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-[#f3d98b]'
                  : linkAcao
              }
            >
              {f.rotulo}
            </Link>
          ))}
        </p>
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>A Comunidade não está liberada para o seu acesso.</p>
        </section>
      ) : irmaos.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            Nenhum Irmão encontrado neste recorte. Confira a busca ou volte
            para Todos.
          </p>
        </section>
      ) : (
        <section className={card}>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {irmaos.map((irmao) => {
              const profissional = irmao.optional.profissional;
              const linha =
                irmao.situacao === 'falecido'
                  ? 'In Memoriam · Memória da Loja'
                  : (irmao.cargoAtual ?? MEMBER_DEGREE_LABELS[irmao.grau]);
              return (
                <Link
                  key={irmao.memberId}
                  href={`/admin/novo/teste-irmao/comunidade/${irmao.memberId}`}
                  className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f7f1df] p-4 hover:bg-[#f1e7cd]"
                >
                  <FotoIrmao fotoUrl={irmao.fotoUrl} nome={irmao.nomeCompleto} tamanho="pequena" />
                  <span className="min-w-0">
                    <strong className="block text-[16px] leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
                      {irmao.nomeCompleto}
                    </strong>
                    <span className="mt-1 block text-sm font-bold text-[#8a6d12]">{linha}</span>
                    {profissional?.profissao ? (
                      <span className="block text-sm text-[#43536b]">
                        {profissional.profissao}
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
            })}
          </div>
          <p className={texto}>
            Sem foto cadastrada, entram as iniciais do Irmão. Nenhum contato
            oculto aparece na busca.
          </p>
        </section>
      )}
    </div>
  );
}
