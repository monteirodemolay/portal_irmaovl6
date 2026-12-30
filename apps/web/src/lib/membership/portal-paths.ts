/**
 * Endereços do cadastro do Irmão no Portal novo (ficha única, 20/12/2026).
 * As telas antigas (Meu Espaço, perfil e diretório em /irmaos, e
 * /configuracoes) levam para estes endereços.
 */
export const PORTAL_IRMAO_BASE = '/admin/novo/teste-irmao';
export const PERFIL_IRMAO_PATH = `${PORTAL_IRMAO_BASE}/comunidade`;
export const COMUNIDADE_PATH = `${PORTAL_IRMAO_BASE}/comunidade`;
export const MEU_PERFIL_PATH = `${PORTAL_IRMAO_BASE}/meu-perfil`;
/** Endereço antigo: hoje só leva ao Meu perfil, onde se edita com a canetinha. */
export const EDITAR_PERFIL_PATH = `${PORTAL_IRMAO_BASE}/editar-perfil`;
export const CONTA_PATH = `${PORTAL_IRMAO_BASE}/conta`;
/** Página de um familiar ou pessoa sem cadastro de Irmão (30/12/2026). */
export const PESSOA_PATH = `${COMUNIDADE_PATH}/pessoa`;

/** Todo nome mostrado no Portal leva ao perfil do Irmão ou à página da pessoa. */
export function hrefDaPessoa(kind: 'member' | 'familyPerson', id: string): string {
  return kind === 'member' ? `${PERFIL_IRMAO_PATH}/${id}` : `${PESSOA_PATH}/${id}`;
}

/** Abre a parte do Meu perfil já em edição, na própria tela. */
export function editarMeuPerfil(parte: string): string {
  return `${MEU_PERFIL_PATH}?editar=${parte}#parte-${parte}`;
}
