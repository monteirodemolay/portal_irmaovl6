import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import {
  BOARD_POSITION_KEYS,
  BOARD_POSITION_LABELS,
  MEMBER_DEGREES,
  MEMBER_SITUATION_STATUSES,
  MEMBER_SITUATION_STATUS_LABELS,
} from '@vl6/shared';
import { combinaComAGestao } from '@/lib/membership/comunidade-gestao';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { loadLegadoDaLojaDTO } from '@/modules/family-legacy/lib/load-legado-da-loja';
import { faltasDaFicha } from '@/modules/membership/lib/acompanhamentos';
import { USER_STATUS_LABEL } from '@/modules/identity-access/user-status-labels';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';
import { ReactivateCentralProfileButton } from '@/modules/central/components/central-moderation-actions';
import { FotoIrmao } from '../foto-irmao';
import { card, linkAcao, linkAtivo, safe, selo, texto, titulo, vazio } from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Comunidade · Portal do Irmão · Verdadeira Luz nº 06' };

// Comunidade VL6 no clone: Irmãos reais do Banco de Dados, pelo caso de uso
// do Diretório já existente, que só entrega o bloco voluntário autorizado.
// Contato oculto nunca aparece na busca. In Memoriam encontrável.
const FILTROS = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'ex-veneraveis', rotulo: 'Ex-Veneráveis' },
  { chave: 'in-memoriam', rotulo: 'In Memoriam' },
] as const;
// Substitui a antiga tela de moderação (01/01/2027): só para quem modera os perfis.
const FILTRO_SUSPENSO = { chave: 'perfil-suspenso', rotulo: 'Perfil suspenso' } as const;

const campoGestao =
  'min-h-11 w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-3 text-[15px] text-[#0b1f3a]';

export default async function ComunidadeIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    filtro?: string;
    situacao?: string;
    grau?: string;
    cargo?: string;
    cidade?: string;
  }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const podeModerar = hasPermission(ctx, 'memberCentral:manage');
  const abas = podeModerar ? [...FILTROS, FILTRO_SUSPENSO] : FILTROS;
  const filtro = abas.some((f) => f.chave === params.filtro) ? params.filtro! : 'todos';
  const termo = params.q?.trim() || undefined;
  const container = createServerContainer();
  const podeLer = hasPermission(ctx, 'memberDirectory:read');
  // Lista única (Luís, 31/12/2026): a Gestão usa esta mesma tela, com os
  // filtros e botões do cadastro. Mesma regra de quem abre o cadastro no perfil.
  const podeEditar = hasPermission(ctx, 'member:update');
  const gestao = podeEditar || hasPermission(ctx, 'member:export');
  const filtros = gestao
    ? {
        situacao: params.situacao || undefined,
        grau: params.grau || undefined,
        cargo: params.cargo || undefined,
        cidade: params.cidade?.trim() || undefined,
      }
    : {};
  const filtrando = Object.values(filtros).some(Boolean);

  const resultado = podeLer
    ? await safe(() =>
        container.useCases.searchDirectory.execute(ctx, {
          // A Gestão busca também em dados do cadastro, logo abaixo.
          termo: gestao ? undefined : termo,
          situacao: filtro === 'in-memoriam' ? 'falecido' : undefined,
        }),
      )
    : null;
  let irmaos = resultado?.ok ? resultado.value.items : [];

  const [membros, contas, papeis] = gestao
    ? await Promise.all([
        safe(() => todosOsIrmaos(ctx.tenantId)),
        hasPermission(ctx, 'user:read')
          ? safe(() => container.useCases.listUsers.execute(ctx))
          : null,
        hasPermission(ctx, 'role:read')
          ? safe(() => container.useCases.listRoles.execute(ctx))
          : null,
      ])
    : [null, null, null];
  const membroPorId = new Map((membros ?? []).map((m) => [m.id, m]));
  const contaPorIrmao = new Map((contas ?? []).map((c) => [c.memberId, c]));
  const papelPorId = new Map((papeis ?? []).map((p) => [p.id, p.nome]));
  if (gestao && resultado?.ok) {
    const textos = resultado.value.searchSuggestions;
    irmaos = irmaos.filter((irmao, i) => {
      const membro = membroPorId.get(irmao.memberId);
      const publico = textos[i]?.text ?? irmao.nomeCompleto;
      return membro
        ? combinaComAGestao(membro, irmao.cargoAtual, publico, termo, filtros)
        : !filtrando && !termo;
    });
  }

  if (filtro === 'ex-veneraveis') {
    const gestoes =
      (await safe(() => container.repositories.boardTerm.listByTenant(ctx.tenantId))) ?? [];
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

  const suspensos =
    filtro === FILTRO_SUSPENSO.chave
      ? await container.useCases.listCentralProfilesAdminView.execute(ctx)
      : null;
  const suspensoPorId = new Map(
    (suspensos?.ok ? suspensos.value : [])
      .filter((perfil) => perfil.suspendedAt)
      .map((perfil) => [perfil.memberId, perfil]),
  );
  if (suspensos) irmaos = irmaos.filter((irmao) => suspensoPorId.has(irmao.memberId));

  // Legado da família (21/12/2026): a busca acha também familiares de fora
  // do Portal, com o recorte autorizado do Legado da Loja.
  const familiares =
    termo && podeLer
      ? ((await safe(() => loadLegadoDaLojaDTO(container, ctx, termo)))?.encontrados ?? []).filter(
          (e) => e.kind === 'familyPerson',
        )
      : [];

  // Ordem alfabética única, sem separar quem tem cargo, conforme correção
  // aprovada por Luís em 18/12/2026. Cargo é só informação no cartão.
  irmaos = [...irmaos].sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR'));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Pessoas e vínculos</span>
        <h1 className={`${titulo} mt-3`}>Comunidade VL6</h1>
        <p className={texto}>
          Irmãos, vínculos e memória em um só lugar. Contato somente quando o Irmão autorizar.
        </p>
        <div className="mt-4"></div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo ?? ''}
            placeholder={
              gestao
                ? 'Buscar por nome, CIM, cidade, cunhada ou profissão'
                : 'Buscar Irmão, profissão ou empresa autorizada'
            }
            aria-label="Buscar na Comunidade"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro !== 'todos' ? <input type="hidden" name="filtro" value={filtro} /> : null}
          {Object.entries(filtros).map(([nome, valor]) =>
            valor ? <input key={nome} type="hidden" name={nome} value={valor} /> : null,
          )}
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-[#f3d98b]"
          >
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {abas.map((f) => (
            <Link
              key={f.chave}
              href={`/admin/novo/teste-irmao/comunidade?${new URLSearchParams({
                ...(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)) as Record<
                  string,
                  string
                >),
                filtro: f.chave,
                ...(termo ? { q: termo } : {}),
              })}`}
              aria-current={filtro === f.chave ? 'page' : undefined}
              className={filtro === f.chave ? linkAtivo : linkAcao}
            >
              {f.rotulo}
            </Link>
          ))}
        </p>
        {gestao ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#d8c98f] bg-[#fffdf7] p-4">
            <p className="m-0 text-xs font-extrabold uppercase tracking-[0.12em] text-[#8a6a1f]">
              Só a Gestão vê
            </p>
            <p className="m-0 mt-3 flex flex-wrap gap-2">
              {hasPermission(ctx, 'member:create') ? (
                <Link href="/admin/pessoas/irmaos/novo" className={linkAtivo}>
                  + Novo Irmão
                </Link>
              ) : null}
              <Link href="/admin/pessoas/irmaos/relatorio" className={linkAcao}>
                Relatório
              </Link>
              {podeEditar ? (
                <Link href="/admin/pessoas/irmaos/fotos" className={linkAcao}>
                  Fotos dos perfis
                </Link>
              ) : null}
              {hasPermission(ctx, 'member:manage') ? (
                <Link href="/admin/pessoas/irmaos/duplicados" className={linkAcao}>
                  Duplicados
                </Link>
              ) : null}
            </p>
            <details className="mt-2" open={filtrando}>
              <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-extrabold text-[#0b1f3a]">
                Filtrar o cadastro
              </summary>
              <form
                key={JSON.stringify(filtros)}
                method="get"
                className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4"
              >
                {termo ? <input type="hidden" name="q" value={termo} /> : null}
                {filtro !== 'todos' ? <input type="hidden" name="filtro" value={filtro} /> : null}
                <select
                  name="situacao"
                  aria-label="Situação"
                  defaultValue={filtros.situacao ?? ''}
                  className={campoGestao}
                >
                  <option value="">Situação: todas</option>
                  {MEMBER_SITUATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {MEMBER_SITUATION_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <select
                  name="grau"
                  aria-label="Grau"
                  defaultValue={filtros.grau ?? ''}
                  className={campoGestao}
                >
                  <option value="">Grau: todos</option>
                  {MEMBER_DEGREES.map((g) => (
                    <option key={g} value={g}>
                      {MEMBER_DEGREE_LABELS[g]}
                    </option>
                  ))}
                </select>
                <select
                  name="cargo"
                  aria-label="Cargo atual"
                  defaultValue={filtros.cargo ?? ''}
                  className={campoGestao}
                >
                  <option value="">Cargo: todos</option>
                  {BOARD_POSITION_KEYS.map((c) => (
                    <option key={c} value={BOARD_POSITION_LABELS[c]}>
                      {BOARD_POSITION_LABELS[c]}
                    </option>
                  ))}
                </select>
                <input
                  name="cidade"
                  aria-label="Cidade"
                  placeholder="Cidade"
                  defaultValue={filtros.cidade ?? ''}
                  className={campoGestao}
                />
                <span className="col-span-2 flex flex-wrap gap-2 lg:col-span-4">
                  <button type="submit" className={linkAtivo}>
                    Filtrar
                  </button>
                  {filtrando ? (
                    <Link href="/admin/novo/teste-irmao/comunidade" className={linkAcao}>
                      Limpar
                    </Link>
                  ) : null}
                </span>
              </form>
            </details>
            <p className="m-0 mt-1 text-sm text-[#43536b]">
              {irmaos.length} {irmaos.length === 1 ? 'Irmão' : 'Irmãos'} neste recorte.
              {podeEditar ? ' Toque no Irmão e use a canetinha para corrigir.' : ''}
            </p>
          </div>
        ) : null}
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>A Comunidade não está liberada para o seu acesso.</p>
        </section>
      ) : null}

      {familiares.length > 0 ? (
        <section className={card}>
          <span className={selo}>Familiares no Legado</span>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {familiares.map((f) => (
              <li
                key={f.id}
                className="rounded-2xl border border-[#e7ddc4] bg-white p-3 text-[15px] text-[#24344d]"
              >
                <Link
                  href={hrefDaPessoa(f.kind, f.id)}
                  className="font-extrabold text-[#0b1f3a] underline-offset-2 hover:underline"
                >
                  {f.nome}
                </Link>
                {f.parenteDe.length > 0 ? (
                  <span className="text-[#43536b]"> · família de {f.parenteDe.join(', ')}</span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className={texto}>
            <Link
              href={`/admin/novo/teste-irmao/legado?q=${encodeURIComponent(termo ?? '')}`}
              className={linkAcao}
            >
              Ver no Legado da Loja
            </Link>
          </p>
        </section>
      ) : null}

      {!podeLer ? null : irmaos.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            {suspensos
              ? 'Nenhum perfil suspenso neste recorte. Para suspender, abra a ficha do Irmão, na parte Privacidade.'
              : 'Nenhum Irmão encontrado neste recorte. Confira a busca ou volte para Todos.'}
          </p>
        </section>
      ) : (
        <section className={card}>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {irmaos.map((irmao) => {
              const suspenso = suspensoPorId.get(irmao.memberId);
              const profissional = irmao.optional.profissional;
              const membro = membroPorId.get(irmao.memberId);
              const conta = contaPorIrmao.get(irmao.memberId);
              const papel = conta ? papelPorId.get(conta.roleId) : null;
              const falta = podeEditar && membro?.situacao === 'ativo' ? faltasDaFicha(membro) : [];
              const linha =
                irmao.situacao === 'falecido'
                  ? 'In Memoriam · Memória da Loja'
                  : (irmao.cargoAtual ?? MEMBER_DEGREE_LABELS[irmao.grau]);
              const cartao = (
                <Link
                  key={irmao.memberId}
                  href={`/admin/novo/teste-irmao/comunidade/${irmao.memberId}`}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e7ddc4] bg-white p-4 hover:bg-[#f7f1df]"
                >
                  <FotoIrmao fotoUrl={irmao.fotoUrl} nome={irmao.nomeCompleto} tamanho="pequena" />
                  <span className="min-w-0">
                    <strong className="block text-[16px] leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
                      {irmao.nomeCompleto}
                    </strong>
                    <span className="mt-1 block text-sm text-[#43536b]">{linha}</span>
                    {profissional?.profissao ? (
                      <span className="block text-sm text-[#43536b]">{profissional.profissao}</span>
                    ) : null}
                    {membro ? (
                      <span className="mt-1 block text-[13px] text-[#5b6472] [overflow-wrap:anywhere]">
                        {[
                          membro.cim ? `CIM ${membro.cim}` : null,
                          MEMBER_SITUATION_STATUS_LABELS[membro.situacao],
                          contas === null || membro.situacao === 'falecido'
                            ? null
                            : conta
                              ? `Acesso: ${USER_STATUS_LABEL[conta.statusConta].toLowerCase()}${papel ? ` (${papel})` : ''}`
                              : 'Sem acesso',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    ) : null}
                    {falta.length > 0 ? (
                      <span className="block text-[13px] font-bold text-[#9b3a1c]">
                        Falta: {falta.join(', ')}
                      </span>
                    ) : null}
                    {suspenso?.suspendedAt ? (
                      <span className="mt-1 block text-[13px] text-[#5b6472] [overflow-wrap:anywhere]">
                        Suspenso em{' '}
                        {suspenso.suspendedAt.toLocaleDateString('pt-BR', {
                          timeZone: 'America/Sao_Paulo',
                        })}
                        . Motivo: {suspenso.suspendedReason ?? 'não informado'}
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
              return suspenso ? (
                <div key={irmao.memberId} className="grid min-w-0 content-start gap-2">
                  {cartao}
                  <div>
                    <ReactivateCentralProfileButton memberId={irmao.memberId} />
                  </div>
                </div>
              ) : (
                cartao
              );
            })}
          </div>
          <p className={texto}>
            Sem foto cadastrada, entram as iniciais do Irmão. Nenhum contato oculto aparece na
            busca.{gestao ? ' Os dados do cadastro aparecem só para a Gestão.' : ''}
          </p>
        </section>
      )}
    </div>
  );
}
