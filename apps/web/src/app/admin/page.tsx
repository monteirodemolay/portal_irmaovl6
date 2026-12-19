import { redirect } from 'next/navigation';

/** A antiga Central de Controle deu lugar à página Hoje da Gestão VL6. */
export default function AdminIndexPage() {
  redirect('/admin/novo');
}
