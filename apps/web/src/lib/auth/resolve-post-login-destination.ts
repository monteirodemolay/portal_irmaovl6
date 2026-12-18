import { PLATFORM_TENANT_ID } from '@vl6/shared';
import { PORTAL_IRMAO_PATH } from './portal-routes';

/**
 * Login unificado (mesma tela pra todo mundo — docs/architecture/07 §7.2):
 * todo mundo cai nas Boas-vindas novas do Portal do Irmão (`/portal`,
 * ver portal-routes.ts), sem redirecionamento por papel. A trava de
 * construção continua valendo no destino: quem não é Luís ou Dino cai
 * no aviso de aprimoramento, sem ver dado fechado. O painel antigo
 * (`/dashboard`) continua existindo por link direto, sem remoção de
 * funcionalidade. Única exceção é o Administrador Geral
 * (`tenantId === platform`, cross-tenant), que não tem Área do Irmão
 * nenhuma pra cair — vai direto pro painel `/plataforma`.
 */
export function resolvePostLoginDestination(tenantId: string): string {
  return tenantId === PLATFORM_TENANT_ID ? '/plataforma' : PORTAL_IRMAO_PATH;
}
