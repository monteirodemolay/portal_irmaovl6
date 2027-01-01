import { requirePagePermission } from '@/lib/auth/require-permission';
import { carregarDadosDaConferencia } from './carregar';
import { compararDados } from './comparar';
import { ListaDaConferencia } from './lista-da-conferencia';

export const metadata = { title: 'Conferência dos dados · Gestão VL6' };
export const dynamic = 'force-dynamic';
// Unir começa pela cópia completa do banco: precisa do tempo máximo.
export const maxDuration = 300;

/** Compara o registro antigo com o atual. Só grava o que a Administração confirma (documento 41). */
export default async function ConferenciaDosDadosPage() {
  const session = await requirePagePermission('tenant:manage');
  const linhas = compararDados(await carregarDadosDaConferencia(session.authContext.tenantId));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div>
        <h1 className="vl6-titulo-tela">Conferência dos dados</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          Compara os dados que ainda estão guardados em dois lugares. Nada é apagado por esta tela,
          e só muda o que a Administração confirmar.
        </p>
      </div>
      <ListaDaConferencia linhas={linhas} />
    </div>
  );
}
