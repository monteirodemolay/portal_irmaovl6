import { redirect } from 'next/navigation';

/**
 * Era o ensaio do Site com login (18/12/2026), com um menu próprio. O
 * Site único de 20/12/2026 fez o mesmo no endereço de verdade, então o
 * link antigo leva a ele e o menu de ensaio saiu (28/12/2026).
 */
export default function SiteLogadoAntigoPage() {
  redirect('/inicio');
}
