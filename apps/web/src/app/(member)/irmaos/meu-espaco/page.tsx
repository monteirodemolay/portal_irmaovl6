import { redirect } from 'next/navigation';
import { EDITAR_PERFIL_PATH } from '@/lib/membership/portal-paths';

/**
 * Meu Espaço antigo. Desde a ficha única (20/12/2026) o Irmão edita o
 * cadastro no Editar perfil do Portal novo, nas mesmas seções da ficha da
 * Secretaria.
 */
export default function MeuEspacoAntigoPage() {
  redirect(EDITAR_PERFIL_PATH);
}
