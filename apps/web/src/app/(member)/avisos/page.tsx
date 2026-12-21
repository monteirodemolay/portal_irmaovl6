import { redirect } from 'next/navigation';
import { CENTRAL_NOTIFICACOES_PATH } from '@/modules/notification/components/sino-notificacoes';

/**
 * Endereço antigo da Central de Avisos. A Central de Notificações única
 * fica no Portal do Irmão (docs/architecture/32); links salvos e avisos
 * antigos com link /avisos chegam lá.
 */
export default function AvisosAntigosPage() {
  redirect(CENTRAL_NOTIFICACOES_PATH);
}
