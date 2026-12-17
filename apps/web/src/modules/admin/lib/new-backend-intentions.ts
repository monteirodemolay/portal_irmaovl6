import type { AdminTool } from './admin-tool-directory';

export const NEW_BACKEND_INTENTIONS = [
  { key: 'hoje', title: 'Hoje', description: 'Pendências, próximos acontecimentos e movimentação recente.' },
  { key: 'publicar', title: 'Publicar', description: 'Acontecimentos, avisos, notícias e o aviso do topo do site.' },
  { key: 'sessao', title: 'Sessão e agenda', description: 'Calendário, presença e revisão das sessões registradas.' },
  { key: 'irmaos', title: 'Irmãos e Gestões', description: 'Cadastros, Gestões, acessos, honrarias e paramaçônicas.' },
  { key: 'memoria', title: 'Memória e acervo', description: 'Acervo, Biblioteca, documentos, fotografias e Conhecimento.' },
  { key: 'comunicacao', title: 'Comunicação', description: 'Artes, modelos, frases, links, notificações e comentários.' },
  { key: 'portal-sistema', title: 'Portal e Sistema', description: 'Cripta, configurações, integrações, termos e auditoria.' },
] as const;

export type NewBackendIntention = (typeof NEW_BACKEND_INTENTIONS)[number]['key'];

/**
 * Destino de cada ferramenta que já existe. A nova organização muda a porta
 * de entrada, não a regra nem a tela de trabalho: nesta primeira fatia, cada
 * cartão abre a tela atual correspondente, com o gate que ela já possui.
 */
export function intentionForAdminTool(tool: AdminTool): Exclude<NewBackendIntention, 'hoje'> {
  if (tool.href.startsWith('/admin/conteudo/agenda')) return 'sessao';
  if (tool.area === 'pessoas') return 'irmaos';
  if (tool.area === 'acervo') return 'memoria';
  if (tool.area === 'sistema' || tool.href.startsWith('/admin/cripta')) return 'portal-sistema';
  if (
    tool.href.startsWith('/admin/comunicacao') ||
    tool.href === '/admin/conteudo/frases' ||
    tool.href === '/admin/conteudo/links' ||
    tool.href === '/admin/conteudo/notificacoes/nova' ||
    tool.href === '/admin/conteudo/noticias/comentarios'
  ) {
    return 'comunicacao';
  }
  return 'publicar';
}
