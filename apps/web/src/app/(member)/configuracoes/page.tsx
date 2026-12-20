import { redirect } from 'next/navigation';
import { CONTA_PATH } from '@/lib/membership/portal-paths';

/**
 * Configurações antigas. Desde a ficha única (20/12/2026) senha,
 * verificação em duas etapas, avisos, Google Agenda, termos, exclusão da
 * conta e aparência ficam na Conta do Portal novo.
 */
export default function ConfiguracoesAntigasPage() {
  redirect(CONTA_PATH);
}
