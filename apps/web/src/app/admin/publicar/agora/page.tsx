import { redirect } from 'next/navigation';

/** A porta única de publicar fica na Gestão VL6 (19/12/2026). */
export default function Page() {
  redirect('/admin/novo/publicar');
}
