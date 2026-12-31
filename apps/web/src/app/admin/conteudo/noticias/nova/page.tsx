import { redirect } from 'next/navigation';
import { requirePagePermission } from '@/lib/auth/require-permission';

/**
 * A criação isolada de notícia foi substituída pela porta única de publicação.
 * O acontecimento nasce primeiro e passa a ser a origem comum de notícia,
 * aviso, fotos, vídeos, documentos, linha do tempo e Constelação.
 */
export default async function NewNewsPage() {
  await requirePagePermission('news:create');
  redirect('/admin/novo/publicar/registrar');
}
