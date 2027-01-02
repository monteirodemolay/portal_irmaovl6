import 'server-only';
import { errorToLogContext, logger } from '@vl6/shared';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

/**
 * Passagem única de 02/01/2027 (documento 41): liga cada filho e cunhada à
 * ficha de Família e Legado e leva ao cadastro o que só a ficha tinha. Roda
 * depois da cópia de segurança. Repetir não muda nada; sai do código depois
 * de conferida.
 */
export async function unirFamilia(): Promise<void> {
  const container = createServerContainer();
  const tenants = await getAdminFirestore().collection('tenants').get();
  for (const { id: tenantId } of tenants.docs) {
    const ctx = {
      uid: 'system:uniao-da-familia',
      tenantId,
      roleId: 'system',
      permissions: ['member:update' as const],
    };
    const total = { irmaos: 0, cadastros: 0, fichas: 0, falhas: 0, discordam: 0 };
    for (const { id: memberId } of await todosOsIrmaos(tenantId)) {
      total.irmaos += 1;
      try {
        const r = await container.useCases.sincronizarFamiliaDoIrmao.execute(ctx, {
          memberId,
          vale: 'ficha',
        });
        if (!r.ok) total.falhas += 1;
        else {
          total.cadastros += r.value.cadastro ? 1 : 0;
          total.fichas += r.value.fichas;
          total.discordam += r.value.discordam;
          // Só o identificador: diz em qual ficha a Administração precisa escolher.
          if (r.value.discordam) logger.info('uniaoDaFamilia: discorda', { memberId });
        }
      } catch (erro) {
        total.falhas += 1;
        logger.error('uniaoDaFamilia: falha', { memberId, ...errorToLogContext(erro) });
      }
    }
    logger.info('uniaoDaFamilia: concluída', total);
  }
}
