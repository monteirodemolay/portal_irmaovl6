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
      'Publicações, notícias, avisos e o aviso do topo do Site. Rascunho não aparece para ninguém; publique quando estiver pronto.',
    numeros: ['news', 'drafts', 'announcements', 'linksActive'],
    pendencias: ['/admin/publicacoes', '/admin/conteudo', '/admin/comunicacao'],
  },
  memoria: {
    cor: '#3d3a5c',
    ajuda:
      'Documentos, fotografias, coleções e exposições da Loja. As contribuições dos Irmãos entram direto e ficam aqui para consulta.',
    numeros: ['archive', 'archivePublished', 'collections', 'exhibitions'],
    pendencias: ['/admin/acervo'],
  },
  biblioteca: {
    cor: '#5a4310',
    ajuda:
      'Cadastre obras, atenda pedidos de empréstimo e registre devoluções. Do cadastro do Irmão, aparece só o nome e o contato para o empréstimo.',
    numeros: ['library', 'loans', 'overdue'],
    pendencias: ['/admin/acervo/biblioteca'],
  },
  conhecimento: {
    cor: '#2f4f6f',
    ajuda: 'Formações publicadas, revisões pendentes e relatórios autorizados. Aqui também ficam as produções dos Irmãos.',
    numeros: ['courses', 'participants', 'completions'],
    pendencias: ['/admin/conhecimento'],
  },
  business: {
    cor: '#1f4f57',
    ajuda:
      'Empresas, vagas e currículos que os próprios Irmãos publicam. Nada depende de aprovação; a Administração corrige o que estiver errado.',
    numeros: [],
    pendencias: ['/admin/pessoas/business', '/admin/pessoas/negocios'],
  },
  paramaconicas: {
    cor: '#5b3a63',
    ajuda: 'Entidades ligadas à Loja, com membros, cargos e responsáveis.',
    numeros: [],
    pendencias: ['/admin/pessoas/paramaconicas'],
  },
  cripta: {
    cor: '#3a2f22',
    ajuda:
      'Cartas, cerimônias e projetor. O conteúdo das cartas não aparece aqui. Demonstração e laboratório ficam em Uso eventual.',
    numeros: [],
    pendencias: ['/admin/cripta'],
  },
  administracao: {
    cor: '#24324a',
    ajuda:
      'Contas de login, perfis e permissões; métricas de uso do Portal e do Site (só Administração); Auditoria, que mostra quem mudou o quê, com o antes e o depois; e as configurações. O número no card soma exclusões das últimas 24 horas e logins que falharam acima do normal.',
    numeros: ['accounts', 'linked'],
    pendencias: ['/admin/configuracoes', '/admin/pessoas/usuarios', '/admin/pessoas/permissoes'],
  },
};
