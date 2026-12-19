import type { AdminWorkspaceArea } from './admin-tool-directory';

/**
 * Apresentação de cada módulo da Gestão VL6 nos cards de entrada e no
 * painel próprio (19/12/2026): cor do card, texto do botão "?" e quais
 * números do panorama aparecem no painel.
 */
export interface ModuloGestao {
  /** Fundo do card de entrada, no padrão institucional. */
  cor: string;
  /** Texto do botão "?" do painel: o que se faz ali, em poucas linhas. */
  ajuda: string;
  /** Chaves de `OverviewMetric` mostradas no painel. */
  numeros: string[];
  /** Prefixos de endereço das pendências do panorama que pertencem ao módulo. */
  pendencias: string[];
}

export const MODULOS_GESTAO: Record<AdminWorkspaceArea, ModuloGestao> = {
  publicar: {
    cor: '#0b1f3a',
    ajuda:
      'Escolha o que vai publicar. Cada opção abre um caminho curto, mostra a prévia e só publica quando você confirma.',
    numeros: ['upcoming', 'news', 'drafts'],
    pendencias: ['/admin/publicacoes'],
  },
  irmaos: {
    cor: '#13234f',
    ajuda:
      'Abra a ficha do Irmão para conferir ou corrigir. A ficha é a mesma que o Secretário e o próprio Irmão veem. Toda mudança fica registrada na Auditoria.',
    numeros: ['members', 'active', 'linked', 'honors'],
    pendencias: ['/admin/pessoas'],
  },
  agenda: {
    cor: '#1f4d3a',
    ajuda:
      'Veja as sessões e eventos que vêm aí e os que já passaram. Sessão sem conteúdo se encerra sozinha. Para lançar algo depois, abra a sessão passada.',
    numeros: ['upcoming'],
    pendencias: ['/admin/conteudo/agenda'],
  },
  comunicacao: {
    cor: '#6b2737',
    ajuda:
      'Notícias, avisos e o aviso do topo do Site. Rascunho não aparece para ninguém; publique quando estiver pronto.',
    numeros: ['news', 'drafts', 'announcements', 'linksActive'],
    pendencias: ['/admin/conteudo', '/admin/comunicacao'],
  },
  biblioteca: {
    cor: '#5a4310',
    ajuda:
      'Cadastre obras, atenda pedidos de empréstimo e registre devoluções. Do cadastro do Irmão, aparece só o nome e o contato para o empréstimo.',
    numeros: ['library', 'loans', 'overdue'],
    pendencias: ['/admin/acervo/biblioteca'],
  },
  acervo: {
    cor: '#3d3a5c',
    ajuda:
      'Documentos, fotografias, coleções e exposições da Loja. As contribuições dos Irmãos entram direto e ficam aqui para consulta.',
    numeros: ['archive', 'archivePublished', 'collections', 'exhibitions'],
    pendencias: ['/admin/acervo'],
  },
  conhecimento: {
    cor: '#2f4f6f',
    ajuda: 'Formações publicadas, revisões pendentes e relatórios autorizados.',
    numeros: ['courses', 'participants', 'completions'],
    pendencias: ['/admin/conhecimento'],
  },
  auditoria: {
    cor: '#4a4a4a',
    ajuda:
      'Métricas mostra como o Portal e o Site são usados (só Administração). Auditoria mostra quem mudou o quê, em qual tela e quando, com o antes e o depois; Administração, Venerável, Secretário e Tesoureiro veem. O número no card soma exclusões das últimas 24 horas e logins que falharam acima do normal.',
    numeros: [],
    pendencias: [],
  },
  acessos: {
    cor: '#24324a',
    ajuda:
      'Contas de login dos Irmãos e os perfis da Gestão. Cada perfil abre os módulos de uma função; os acessos se somam.',
    numeros: ['accounts', 'linked'],
    pendencias: [],
  },
  sistema: {
    cor: '#3a2f22',
    ajuda: 'Cripta, configurações gerais, integrações e termos. Uso da Administração.',
    numeros: [],
    pendencias: ['/admin/configuracoes', '/admin/cripta'],
  },
};
