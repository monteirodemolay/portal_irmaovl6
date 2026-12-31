import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { fimDoPeriodo, hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  loadCadeirasDaGestao,
  loadMemoriaLinhaDoTempo,
  periodo,
} from '@/modules/archive/lib/memoria-loaders';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { FotoIrmao } from '../../../foto-irmao';
import { card, formatarData, linkAcao, safe, titulo, vazio } from '../../../etapa2-ui';
import { CabecalhoPorta } from '../../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Gestão · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

// Página da gestão no Portal novo (fase 2, 21/12/2026): administração na
// ordem dos cargos, cada nome ligado ao Perfil, e os eventos do período.
export default async function MemoriaGestaoPage({
  params,
}: {
  params: Promise<{ gestaoId: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'boardTerm:read')) notFound();
  const { gestaoId } = await params;
  const container = createServerContainer();
  const gestao = await container.repositories.boardTerm.findById(gestaoId);
  if (!gestao || gestao.tenantId !== ctx.tenantId) notFound();

  const [cadeiras, linha] = await Promise.all([
    safe(() => loadCadeirasDaGestao(container, gestao)).then((v) => v ?? []),
    safe(() => loadMemoriaLinhaDoTempo(container, ctx)).then((v) => v ?? []),
  ]);
  const inicio = new Date(gestao.periodoInicio).getTime();
  const fim = fimDoPeriodo(gestao.periodoFim).getTime();
  const eventos = linha
    .filter((e) => e.tipo === 'evento')
    .filter((e) => e.data.getTime() >= inicio && e.data.getTime() <= fim)
    .sort((a, b) => b.data.getTime() - a.data.getTime());

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta nome={gestao.nome} descricao={periodo(gestao)}>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href={`${MEMORIA_BASE}/linha-do-tempo?ver=gestoes`} className={linkAcao}>
            Todas as gestões
          </Link>
        </p>
      </CabecalhoPorta>

      <section className={card}>
        <h2 className={titulo}>Administração</h2>
        {cadeiras.length ? (
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cadeiras.map((c) => (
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
        ) : (
          <p className={vazio}>A administração desta gestão ainda não foi cadastrada.</p>
        )}
      </section>

      <section className={card}>
        <h2 className={titulo}>Eventos do período</h2>
        {eventos.length ? (
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {eventos.map((e) => (
              <li key={e.key} className="border-t border-[#efe7d2] pt-2 first:border-t-0">
                <span className="block text-sm text-[#43536b]">{formatarData(e.data)}</span>
                {e.href ? (
                  <Link href={e.href} className="font-extrabold text-[#0b1f3a] hover:underline">
                    {e.titulo}
                  </Link>
                ) : (
                  <strong className="text-[#0b1f3a]">{e.titulo}</strong>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={vazio}>Nenhum evento registrado neste período.</p>
        )}
      </section>
    </div>
  );
}
