import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MemoryConstellation } from '@/modules/archive/components/memory-constellation';
import { loadConstellationMemories } from '@/modules/archive/lib/constellation-memories';
import { card, safe, texto, titulo, vazio } from '../../../etapa2-ui';
import { VoltarConstelacao } from '../constelacao-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Lembranças · Constelação · Portal do Irmão · Verdadeira Luz nº 06',
};

// Lembranças (fase 3, 21/12/2026): a Constelação antiga, com o mesmo
// carregador, a mesma permissão e o mesmo componente, dentro do Portal.
export default async function LembrancasPage() {
  const session = await requireSession();
  const pode = hasPermission(session.authContext, 'archiveRelation:read');
  const dados = pode
    ? await safe(() =>
        loadConstellationMemories(session.authContext, session.role, createServerContainer()),
      )
    : null;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <p className="m-0 text-sm text-[#43536b]">
          <VoltarConstelacao /> / Lembranças
        </p>
        <h1 className={`${titulo} mt-3`}>Lembranças</h1>
        <p className={texto}>Escolha um ano. As fotos e os eventos daquele tempo passam na tela.</p>
      </section>
      <section className={card}>
        {dados ? (
          <MemoryConstellation initial={dados} />
        ) : (
          <p className={vazio}>As Lembranças não estão liberadas para o seu acesso.</p>
        )}
      </section>
    </div>
  );
}
