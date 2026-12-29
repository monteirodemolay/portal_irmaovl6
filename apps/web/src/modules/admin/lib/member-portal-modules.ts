import type { PermissionKey } from '@vl6/shared';

export interface MemberPortalModule {
  label: string;
  href: string;
  description: string;
  /** Sem permissão: qualquer sessão do Portal, como no menu atual. */
  permission?: PermissionKey;
  anyPermissions?: PermissionKey[];
  /** Minhas cartas só aparece para Irmão ativo vinculado, como hoje. */
  activeMemberOnly?: boolean;
  subpages: string[];
  feedsFrom: string;
  data: string;
  destination: 'Fechado' | 'Fechado e público' | 'Público';
}

/**
 * Menu fechado do Irmão, item por item. O novo back-end não recria essas
 * telas nesta fatia: mostra o módulo, suas subpáginas e abre a tela atual,
 * preservando permissão, grau e regra de cada uma.
 */
export const MEMBER_PORTAL_MODULES: MemberPortalModule[] = [
  {
    label: 'Início',
    href: '/dashboard',
    description: 'Próxima sessão, Palavra, avisos, aniversários e destaques.',
    subpages: [],
    feedsFrom: 'Frases, acontecimentos, avisos, notícias e Irmãos',
    data: 'Lê events, announcements, news, inspirationalQuotes e members',
    destination: 'Fechado',
  },
  {
    label: 'Meus compromissos',
    href: '/agenda',
    description: 'Compromissos, tarefas e anotações que só o próprio Irmão vê.',
    subpages: [],
    feedsFrom: 'O próprio Irmão e o Google Agenda dele',
    data: 'Itens pessoais nas coleções próprias da agenda',
    destination: 'Fechado',
  },
  {
    label: 'Notificações',
    href: '/portal/avisos',
    description: 'Central de Notificações: abriu, ficou lido; só o que pede atenção.',
    subpages: [],
    feedsFrom: 'Avisos e Notificação pessoal',
    data: 'Lê announcements e notifications; leitura grava na notificação do próprio Irmão',
    destination: 'Fechado',
  },
  {
    label: 'Irmãos',
    href: '/irmaos',
    description: 'Diretório, Meu Perfil, Meus Negócios, Galeria de Honra e privacidade.',
    permission: 'memberDirectory:read',
    subpages: [
      'Comunidade',
      'Meu Perfil',
      'Meus Negócios',
      'Galeria de Honra',
      'Privacidade e visibilidade',
    ],
    feedsFrom: 'Irmãos, Central VL6, Negócios e Honrarias',
    data: 'Lê members e memberCentralProfiles; perfil e negócio gravam nas coleções próprias existentes',
    destination: 'Fechado',
  },
  {
    label: 'Paramaçônicas',
    href: '/paramaconicas',
    description: 'Entidades, integrantes e cargos das paramaçônicas.',
    permission: 'paramasonicCommunity:read',
    subpages: ['Detalhe da entidade'],
    feedsFrom: 'Paramaçônicas',
    data: 'Lê paramasonicEntities, paramasonicEntityMembers e paramasonicEntityPositions',
    destination: 'Fechado',
  },
  {
    label: 'Palavra do Venerável',
    href: '/palavra-do-veneravel',
    description: 'Palavra atual, arquivo e publicação pelo Venerável da Gestão vigente.',
    subpages: ['Palavra aberta', 'Publicar a Palavra'],
    feedsFrom: 'Publicar a Palavra do Venerável',
    data: 'Lê e grava news da categoria Palavra, ligada à Gestão vigente',
    destination: 'Fechado e público',
  },
  {
    label: 'Notícias',
    href: '/noticias',
    description: 'Notícias publicadas, arquivo completo e comentários moderados.',
    subpages: ['Notícia aberta', 'Todas as notícias'],
    feedsFrom: 'Notícias e Moderação de comentários',
    data: 'Lê news publicado; comentário grava em newsComments para moderação',
    destination: 'Fechado e público',
  },
  {
    label: 'Acervo VL6',
    href: '/acervo',
    description: 'Memória, documentos, Biblioteca, fotos, Gestões, coleções e busca.',
    permission: 'archiveItem:read',
    subpages: [
      'Visão geral',
      'Documentos',
      'Biblioteca',
      'Fotos e vídeos',
      'Gestões',
      'Coleções',
      'Exposições',
      'Contribuir',
      'Linha do tempo',
      'Constelação',
      'Pessoas',
      'Pesquisar tudo',
      'Favoritos',
    ],
    feedsFrom: 'Acervo, Biblioteca, Documentos, Fotografias e vídeos, Gestões e Contribuições',
    data: 'Lê archiveItems e coleções ligadas; contribuição e empréstimo gravam nas coleções próprias existentes',
    destination: 'Fechado',
  },
  {
    label: 'Conhecimento VL6',
    href: '/conhecimento',
    description: 'Formações por grau, jornada, atividades, progresso e certificados.',
    anyPermissions: ['member:read', 'knowledge:read'],
    subpages: [
      'Visão geral',
      'Minha jornada',
      'Formações',
      'Conhecimento rápido',
      'Atividades',
      'Meu progresso',
    ],
    feedsFrom: 'Gestão do Conhecimento, Revisões e Relatórios autorizados',
    data: 'Lê knowledgeCourses; progresso e tentativa gravam em knowledgeProgress e knowledgeAttempts',
    destination: 'Fechado',
  },
  {
    label: 'Links Úteis',
    href: '/links-uteis',
    description: 'Links publicados e sugestão de novo link.',
    permission: 'link:read',
    subpages: [],
    feedsFrom: 'Links úteis',
    data: 'Lê links; sugestão grava em linkSuggestions para decisão',
    destination: 'Fechado',
  },
  {
    label: 'Minhas cartas',
    href: '/cripta',
    description: 'Cartas da Cripta do próprio Irmão, painel, liberadas e comprovante.',
    activeMemberOnly: true,
    subpages: ['Painel', 'Minhas cartas', 'Cartas liberadas', 'Comprovante'],
    feedsFrom: 'Cripta e Projetor e cerimônias, sem leitura do conteúdo pela Administração',
    data: 'Coleções restritas cripta*V1; conteúdo só do autor e do fluxo autorizado',
    destination: 'Fechado',
  },
  {
    label: 'Configurações',
    href: '/configuracoes',
    description: 'Perfil, privacidade, notificações, termos e preferências pessoais.',
    subpages: ['Perfil e diretório', 'Termos e privacidade'],
    feedsFrom: 'Autoatendimento do Irmão; termos alimentados em Termos e privacidade',
    data: 'Grava preferências próprias e aceite legal nas coleções existentes',
    destination: 'Fechado',
  },
  {
    label: 'Visitar site da Loja',
    href: 'https://www.vl6.com.br/',
    description: 'Site público institucional da Verdadeira Luz nº 06.',
    subpages: ['Palavra', 'Notícias', 'Gestões', 'História', 'Paramaçônicas', 'Contato'],
    feedsFrom: 'Publicar, Palavra, Notícias, Gestões e Aviso do topo',
    data: 'Lê somente conteúdo público publicado',
    destination: 'Público',
  },
];
