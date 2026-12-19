import { redirect } from 'next/navigation';

/** A Administração geral foi absorvida pela entrada e pelos módulos da Gestão VL6. */
export default function AdministracaoPage() {
  redirect('/admin/novo');
}
