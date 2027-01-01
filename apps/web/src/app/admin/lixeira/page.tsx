import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { Badge, EmptyState, cn } from '@vl6/ui';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { excluidosDaBiblioteca, excluidosDaMemoria } from './itens-da-lixeira';
import { RestaurarBotao } from './restaurar-botao';

export const metadata = { title: 'Lixeira · Gestão VL6' };

/**
 * Lixeira única (documento 41). Cada pessoa vê só os tipos que a permissão
 * dela alcança. Não existe exclusão definitiva aqui.
 */
export default async function LixeiraPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const session = await requirePagePermission(['archiveItem:delete', 'libraryItem:manage']);
  const { tenantId } = session.authContext;
  const tipos = [
    {
      chave: 'fotos',
      rotulo: 'Fotos e documentos',
      pode: hasPermission(session.authContext, 'archiveItem:delete'),
      carregar: excluidosDaMemoria,
    },
    {
      chave: 'livros',
      rotulo: 'Livros',
      pode: hasPermission(session.authContext, 'libraryItem:manage'),
      carregar: excluidosDaBiblioteca,
    },
  ].filter((tipo) => tipo.pode);

  const pedido = (await searchParams).tipo;
  const atual = tipos.find((tipo) => tipo.chave === pedido)?.chave ?? 'tudo';
  const itens = (
    await Promise.all(
      tipos
        .filter((tipo) => atual === 'tudo' || tipo.chave === atual)
        .map((tipo) => tipo.carregar(tenantId)),
    )
  )
    .flat()
    .sort((a, b) => (b.excluidoEm?.getTime() ?? 0) - (a.excluidoEm?.getTime() ?? 0));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div>
        <h1 className="vl6-titulo-tela">Lixeira</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          O que foi excluído continua guardado e volta exatamente como estava.
        </p>
      </div>
      {tipos.length > 1 && (
        <nav aria-label="Tipo de item" className="flex flex-wrap gap-2">
          {[{ chave: 'tudo', rotulo: 'Tudo' }, ...tipos].map((tipo) => (
            <Link
              key={tipo.chave}
              href={tipo.chave === 'tudo' ? '/admin/lixeira' : `/admin/lixeira?tipo=${tipo.chave}`}
              aria-current={atual === tipo.chave ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-extrabold',
                atual === tipo.chave
                  ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                  : 'border-[#d8c98f] bg-white text-[#0b1f3a] hover:bg-[#f7f1df]',
              )}
            >
              {tipo.rotulo}
            </Link>
          ))}
        </nav>
      )}
      {itens.length === 0 ? (
        <EmptyState title="Lixeira vazia" description="Nenhum item excluído neste recorte." />
      ) : (
        <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0">
          {itens.map((item) => (
            <li
              key={item.id}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white p-4"
            >
              <div className="min-w-0">
                <h2 className={`${ui.linkTitulo} m-0`}>{item.nome}</h2>
                <p className="m-0 text-sm text-[#43536b]">{item.detalhe}</p>
                {item.motivo && <p className="m-0 text-sm text-[#43536b]">Motivo: {item.motivo}</p>}
                {item.excluidoEm && (
                  <Badge variant="outline" className="mt-2 text-xs">
                    Excluído em{' '}
                    {item.excluidoEm.toLocaleDateString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                    })}
                  </Badge>
                )}
              </div>
              <RestaurarBotao acao={item.restaurar} nome={item.nome} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
