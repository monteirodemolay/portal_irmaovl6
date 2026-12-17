import { redirect } from 'next/navigation';

/**
 * A prévia cumpriu sua função: Luís aprovou a opção 3 em 17/12/2026 e
 * ela entrou na História. O endereço antigo só redireciona, sem página
 * duplicada para manter.
 */
export default function PreviaTemploHistoriaPage() {
  redirect('/inicio/historia');
}
