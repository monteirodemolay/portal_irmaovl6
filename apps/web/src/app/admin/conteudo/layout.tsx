import { headers } from 'next/headers';
import { AdminAreaWorkspace } from '@/components/layout/admin-area-workspace';
import { PATHNAME_HEADER } from '@/middleware';

/** Frases e links úteis pertencem ao menu Portal; o restante, a Publicar. */
export default async function ConteudoLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';
  const area = /^\/admin\/conteudo\/(frases|links)(\/|$)/.test(pathname) ? 'portal' : 'publicar';
  return <AdminAreaWorkspace area={area}>{children}</AdminAreaWorkspace>;
}
