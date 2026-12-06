import { headers } from 'next/headers';
import { AdminAreaWorkspace } from '@/components/layout/admin-area-workspace';
import { PATHNAME_HEADER } from '@/middleware';

/** Modelos de arte pertencem ao menu Portal; a comunicação do dia a dia, a Publicar. */
export default async function ComunicacaoLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';
  const area = /^\/admin\/comunicacao\/modelos(\/|$)/.test(pathname) ? 'portal' : 'publicar';
  return <AdminAreaWorkspace area={area}>{children}</AdminAreaWorkspace>;
}
