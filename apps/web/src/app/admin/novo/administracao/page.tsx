import { redirect } from 'next/navigation';

/** A Administração geral foi absorvida pela página Hoje e pelas áreas da Gestão VL6. */
export default function AdministracaoPage() {
  redirect('/admin/novo');
}
