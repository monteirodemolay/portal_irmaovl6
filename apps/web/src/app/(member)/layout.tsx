import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { getCurrentSessionUnfiltered } from '@/lib/auth/get-current-session';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from '@/lib/auth/portal-construction-lock';
import { loginUrlWithRedirect } from '@/lib/auth/login-redirect';
import { isPresenceLinkPath } from '@/lib/auth/presence-link-exception';
import { resolveMemberDisplayName } from '@/lib/membership/resolve-display-name';
import { getLegalAcceptanceStatus } from '@/lib/legal/get-legal-acceptance-status';
import { LEGAL_DOCUMENT_SLUGS, LEGAL_DOCUMENT_TITLES } from '@/lib/legal/document-slug';
import {
  FirstAccessWelcomeOverlay,
  type PendingLegalDoc,
} from '@/modules/legal/components/first-access-welcome-overlay';
import { PATHNAME_HEADER } from '@/middleware';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';
import { CascaIrmaoNovo } from '../admin/novo/casca-nova';

const TERMOS_E_PRIVACIDADE_PATH = '/irmaos/configuracoes/termos-e-privacidade';

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSessionUnfiltered();
  if (!session) {
    // Preserva o destino (ex.: link direto de publicar a Palavra): sem isto,
    // depois do login a pessoa cai na tela inicial e perde o link.
    const headerList = await headers();
    redirect(loginUrlWithRedirect(headerList.get(PATHNAME_HEADER)));
  }

  if (!(await canSeePortalUnderConstruction(session))) {
    // Única exceção à trava: a página do link de confirmação de presença,
    // sem acesso às demais áreas (Luís, 19/12/2026). O topo é o do Site:
    // para quem a trava barra, o menu só traz as páginas públicas.
    const lockedHeaders = await headers();
    if (isPresenceLinkPath(lockedHeaders.get(PATHNAME_HEADER))) {
      return (
        <CascaAvulsa>
          <main className="px-4 py-6">{children}</main>
        </CascaAvulsa>
      );
    }
    redirect(PORTAL_EM_APRIMORAMENTO_PATH);
  }

  const container = createServerContainer();

  // Gate de reaceite obrigatório (docs/legal/04-sistema-de-versionamento.md
  // §4) — na própria página de aceite (`/irmaos/configuracoes/termos-e-privacidade`)
  // não mostra o overlay por cima, pra não duplicar a mesma ação: essa página
  // já tem seu próprio cartão de aceite.
  const headerList = await headers();
  const pathname = headerList.get(PATHNAME_HEADER) ?? '';
  const isOnTermosPage = pathname.startsWith(TERMOS_E_PRIVACIDADE_PATH);

  const [legalStatus, member] = await Promise.all([
    isOnTermosPage ? Promise.resolve([]) : getLegalAcceptanceStatus(session.authContext),
    container.repositories.member.findByUserId(session.authContext.tenantId, session.user.id),
  ]);
  const pendingStatuses = legalStatus.filter((doc) => doc.pendente);

  let pendingDocs: PendingLegalDoc[] = [];
  if (pendingStatuses.length > 0) {
    const versions = await Promise.all(
      pendingStatuses.map((status) =>
        container.useCases.listLegalDocumentVersions.execute(session.authContext, status.documento),
      ),
    );
    pendingDocs = pendingStatuses.map((status, index) => {
      const result = versions[index];
      const vigente = result?.ok ? result.value[0] : undefined;
      return {
        documento: status.documento,
        titulo: LEGAL_DOCUMENT_TITLES[status.documento],
        versao: status.versaoVigente ?? vigente?.versao ?? '',
        diffResumo: vigente?.diffResumo ?? null,
        markdown: vigente?.conteudoMarkdown ?? '',
        slug: LEGAL_DOCUMENT_SLUGS[status.documento],
      };
    });
  }
  // Primeiro acesso de verdade (nunca aceitou nenhum dos dois documentos) tem
  // tom de boas-vindas; reaceite de uma versão atualizada tem tom mais sóbrio
  // — mesmo overlay, textos diferentes (ver `FirstAccessWelcomeOverlay`).
  const isFirstAccess = pendingStatuses.length > 0 && pendingStatuses.every((s) => !s.aceitoEm);

  const displayName = resolveMemberDisplayName(member, session.user.email);

  // Um só padrão (31/12/2026): toda tela do Irmão usa a casca com o topo do
  // Site. O menu lateral antigo e a gaveta da Agenda, que nenhum botão mais
  // abria, saíram; sem eles, cada página lê menos o banco.
  return (
    <>
      <CascaIrmaoNovo>{children}</CascaIrmaoNovo>
      {pendingDocs.length > 0 && (
        <FirstAccessWelcomeOverlay
          displayName={displayName.split(' ')[0] ?? displayName}
          pendingDocs={pendingDocs}
          isFirstAccess={isFirstAccess}
        />
      )}
    </>
  );
}
