import { requirePagePermission } from '@/lib/auth/require-permission';
import { carregarDadosDaConferencia } from './carregar';
import { compararDados } from './comparar';
import { ListaDaConferencia } from './lista-da-conferencia';

export const metadata = { title: 'Conferência dos dados · Gestão VL6' };
export const dynamic = 'force-dynamic';

/** Compara o registro antigo com o atual, sem gravar nada (documento 41). */
export default async function ConferenciaDosDadosPage() {
  const session = await requirePagePermission('tenant:manage');
  const linhas = compararDados(await carregarDadosDaConferencia(session.authContext.tenantId));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div>
        <h1 className="vl6-titulo-tela">Conferência dos dados</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          Compara os dados que ainda estão guardados em dois lugares. Esta tela só mostra: nada é
          alterado nem apagado por ela.
        </p>
      </div>
      <ListaDaConferencia linhas={linhas} />
    </div>
  );
}
