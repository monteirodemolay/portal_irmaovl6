import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import {
  canSeeAdministracao,
  canSeeGestao,
  isAdminPathAllowed,
  isAdminTier,
} from '@/lib/auth/is-admin-tier';
import { requireSession } from '@/lib/auth/require-session';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from '@/lib/auth/portal-construction-lock';
import { PATHNAME_HEADER } from '@/middleware';
import { CascaGestao } from './novo/casca-gestao';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';

  // Clone do Site com login em pop-up: esta rota exata precisa abrir
  // deslogada para mostrar só a fachada pública e o login na mesma
  // página. A decisão de sessão e trava mora na própria página, no
  // servidor; nenhuma outra tela do clone ou da Administração abre
  // sem sessão por esta exceção.
  if (pathname === '/admin/novo/teste-irmao/site-logado') {
    return <>{children}</>;
  }

  const session = await requireSession();

  // Clone do Portal do Irmão e suas telas (Etapa 1: Agenda, Avisos,
  // Palavra e Notícias, Editar Perfil): sem Central e sem menu de
  // Gestão, topo fino em admin/novo/layout.tsx. A trava autorizada por
  // Luís continua valendo aqui: só Luís e Dino veem o Portal em
  // construção, os demais Irmãos caem no aviso institucional.
  if (pathname === '/admin/novo/teste-irmao' || pathname.startsWith('/admin/novo/teste-irmao/')) {
    if (!(await canSeePortalUnderConstruction(session))) {
      redirect(PORTAL_EM_APRIMORAMENTO_PATH);
    }
    return <>{children}</>;
  }

  if (!isAdminTier(session.role)) {
    notFound();
  }
  if (!isAdminPathAllowed(session.role, pathname)) {
    notFound();
  }

  // Gestão VL6 (página inicial, áreas e Publicar pelo Evento): mesma regra
  // de entrada de sempre; cada tela de /admin mantém a sua permissão.
  if (
    (pathname === '/admin/novo' || pathname.startsWith('/admin/novo/')) &&
    !canSeeGestao(session.role)
  ) {
    notFound();
  }

  // Conta teste do Irmão comum: só quem vê a Administração geral.
  if (
    (pathname === '/admin/novo/administracao' ||
      pathname.startsWith('/admin/novo/administracao/')) &&
    !canSeeAdministracao(session.role)
  ) {
    notFound();
  }

  // Palco do projetor da Cripta: tela de cerimônia em tela cheia, sem casca.
  if (pathname === '/admin/cripta/projetor' || pathname.startsWith('/admin/cripta/projetor/')) {
    return <>{children}</>;
  }

  // Gestão VL6: casca única para a página inicial, as áreas e todas as
  // telas de /admin (19/12/2026). A antiga Central de Administração, com
  // menu lateral e abas, saiu; os gates acima continuam valendo.
  return (
    <CascaGestao session={session} pathname={pathname}>
      {children}
    </CascaGestao>
  );
}
