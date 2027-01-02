import { logger } from '@vl6/shared';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { carregarDadosDaConferencia } from './carregar';
import { ASSUNTOS, compararDados, type Linha } from './comparar';
import { ListaDaConferencia } from './lista-da-conferencia';

export const metadata = { title: 'Conferência dos dados · Gestão VL6' };
export const dynamic = 'force-dynamic';
// Unir começa pela cópia completa do banco: precisa do tempo máximo.
export const maxDuration = 300;

/** Compara o registro antigo com o atual. Só grava o que a Administração confirma (documento 41). */
export default async function ConferenciaDosDadosPage() {
  const session = await requirePagePermission('tenant:manage');
  const linhas = compararDados(await carregarDadosDaConferencia(session.authContext.tenantId));
  // Só contagens, sem nome nem dado: diz o que falta unir.
  logger.info('conferencia: situação', {
    contagem: Object.fromEntries(
      ASSUNTOS.map(({ chave }) => {
        const dele = linhas.filter((l) => l.assunto === chave);
        const quantos = (r: Linha['resultado']) => dele.filter((l) => l.resultado === r).length;
        return [chave, `${quantos('decidir')}/${quantos('unir')}/${quantos('igual')}`];
      }),
    ),
  });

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
