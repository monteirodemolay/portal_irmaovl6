import { redirect } from 'next/navigation';

/** O uso eventual agora fica no fim da página de cada área da Gestão VL6. */
export default function AdministracaoAvancadaPage() {
  redirect('/admin/novo/portal-sistema');
}
