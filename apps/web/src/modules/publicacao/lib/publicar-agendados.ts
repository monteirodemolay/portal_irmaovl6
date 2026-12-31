import 'server-only';
import type { ServerContainer } from '@vl6/infra';
import { publicarVencidasEInformarProxima } from '@/modules/content/lib/publish-due-palavras';
import { publicarAcontecimentosVencidos } from './publicar-acontecimento';

/**
 * Tudo o que tem hora marcada, num lugar só: Palavra do Venerável e
 * acontecimentos. Chamado pela rotina diária e pelas leituras em cache do
 * Portal e do Site, que guardam `proximaAgendada` e voltam na hora certa.
 */
export async function publicarAgendadosEInformarProxima(
  container: ServerContainer,
  tenantId: string,
  now: Date = new Date(),
): Promise<{ publicadas: number; proximaAgendada: string | null }> {
  const palavras = await publicarVencidasEInformarProxima(container, tenantId, now);
  const acontecimentos = await publicarAcontecimentosVencidos(container, tenantId, now);
  return {
    publicadas: palavras.publicadas + acontecimentos.publicados,
    proximaAgendada:
      [palavras.proximaAgendada, acontecimentos.proximo]
        .filter((data): data is string => Boolean(data))
        .sort()[0] ?? null,
  };
}
