import type { PermissionKey } from '@vl6/shared';
import {
  MODULOS_DO_PORTAL,
  TITULO_DO_MODULO,
  type ModuloDoPortal,
} from '@/lib/modulos/modulos-do-portal';

/**
 * Os dez módulos do Portal (aprovados por Luís em 01/01/2027, documento 41):
 * os mesmos nomes e a mesma ordem no menu do Irmão (`portal-menu.ts`) e na
 * Gestão. Cada módulo tem um painel próprio em `/admin/novo/<módulo>`,
 * montado a partir deste registro. Publicar não é módulo: é a porta única
 * (`PUBLICAR_HREF`), um botão. O nome do tipo segue `Area` por
 * compatibilidade com o código que já o usa.
 */
export type AdminWorkspaceArea = ModuloDoPortal;

/**
 * - `rotina`: operação do dia a dia; aparece na página da área.
 * - `avancado`: migração, reconciliação, conferência, lixeira, diagnóstico,
 *   ensaio ou configuração do sistema; aparece em "Uso eventual", no fim da
 *   página da área.
 */
export type AdminToolTier = 'rotina' | 'avancado';

export type AdminAdvancedSection =
  | 'Migrações e reconciliações'
  | 'Conferências e saneamento'
  | 'Lixeiras'
  | 'Diagnóstico'
  | 'Ensaios da Cripta'
  | 'Sistema';

export interface AdminTool {
  href: string;
  label: string;
  /** Agrupamento usado pela busca da Gestão VL6. */
  group: string;
  /** Basta uma. Lista vazia = qualquer sessão administrativa. */
  permissions: PermissionKey[];
  area: AdminWorkspaceArea;
  tier: AdminToolTier;
  /** Uma das telas principais da área (no máximo cinco por área). */
  destaque?: boolean;
  /** Só porta de entrada (a tela "Nova publicação" já a oferece). Segue na busca. */
  entry?: boolean;
  description?: string;
  /** Obrigatório quando `tier === 'avancado'`. */
  section?: AdminAdvancedSection;
}

export interface AdminAreaInfo {
  key: AdminWorkspaceArea;
  title: string;
  description: string;
}

/** Ordem dos módulos nos cards de entrada, no menu do Irmão e no da Gestão. */
export const ADMIN_AREA_ORDER: AdminWorkspaceArea[] = MODULOS_DO_PORTAL.map(
  (modulo) => modulo.chave,
);

export const ADMIN_AREAS: Record<AdminWorkspaceArea, AdminAreaInfo> = {
  irmaos: {
    key: 'irmaos',
    title: TITULO_DO_MODULO.irmaos,
    description: 'Cadastro, família, Gestões, honrarias e biografias.',
  },
  agenda: {
    key: 'agenda',
    title: TITULO_DO_MODULO.agenda,
    description: 'Sessões e eventos que vêm aí e os que já passaram.',
  },
  comunicacao: {
    key: 'comunicacao',
    title: TITULO_DO_MODULO.comunicacao,
    description: 'Publicações, notícias, avisos, artes, frases e links.',
  },
  memoria: {
    key: 'memoria',
    title: TITULO_DO_MODULO.memoria,
    description: 'Documentos, fotografias, coleções, exposições e contribuições.',
  },
  biblioteca: {
    key: 'biblioteca',
    title: TITULO_DO_MODULO.biblioteca,
    description: 'Obras, empréstimos, estantes e etiquetas.',
  },
  conhecimento: {
    key: 'conhecimento',
    title: TITULO_DO_MODULO.conhecimento,
    description: 'Formações, revisões, relatórios e produções dos Irmãos.',
  },
  business: {
    key: 'business',
    title: TITULO_DO_MODULO.business,
    description: 'Empresas, vagas e currículos dos Irmãos.',
  },
  paramaconicas: {
    key: 'paramaconicas',
    title: TITULO_DO_MODULO.paramaconicas,
    description: 'Entidades ligadas à Loja, membros e cargos.',
  },
  cripta: {
    key: 'cripta',
    title: TITULO_DO_MODULO.cripta,
    description: 'Cartas, cerimônias, projetor e manutenção.',
  },
  administracao: {
    key: 'administracao',
    title: TITULO_DO_MODULO.administracao,
    description: 'Acessos, perfis, métricas, auditoria e configurações.',
  },
};

/** Endereços das áreas antigas, que levam ao módulo de hoje. */
export const AREA_ANTIGA: Record<string, AdminWorkspaceArea> = {
  sessao: 'agenda',
  acervo: 'memoria',
  auditoria: 'administracao',
  acessos: 'administracao',
  sistema: 'administracao',
  'portal-sistema': 'administracao',
};

/** Porta única de publicação: botão da Gestão, não módulo. */
export const PUBLICAR_HREF = '/admin/novo/publicar';

export function adminAreaHref(area: AdminWorkspaceArea): string {
  return `/admin/novo/${area}`;
}

const EDITORIAL_READ: PermissionKey[] = [
  'event:read',
  'announcement:read',
  'news:read',
  'communication:manage',
  'archiveItem:create',
];

/**
 * Fonte única das telas administrativas. A ordem dentro de cada área é a
 * ordem em que aparecem na página da área. O teste `admin-tool-directory.test.ts` garante que toda
 * `page.tsx` estática de `/admin` está aqui (ou é tela de criação/redirect
 * listada abaixo) — nenhuma tela fica sem entrada.
 *
 * Apenas destinos de ferramentas: nunca indexa registros pessoais, cartas ou segredos.
 */
export const ADMIN_TOOLS: AdminTool[] = [
  // ── Irmãos e Gestões ──────────────────────────────────────────────────
  {
    href: '/admin/pessoas/irmaos',
    label: 'Irmãos',
    description: 'Comunidade com os filtros do cadastro; a edição é no perfil de cada Irmão.',
    group: 'Pessoas e Loja',
    permissions: ['member:read'],
    area: 'irmaos',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/gestoes',
    label: 'Gestões',
    description: 'Gestões e nominatas.',
    group: 'Pessoas e Loja',
    permissions: ['boardTerm:read'],
    area: 'irmaos',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/biografias',
    label: 'Biografias dos Ex-Veneráveis',
    description: 'Pop-up de cada Ex-Venerável no site, textos da família e quem tem cadastro.',
    group: 'Pessoas e Loja',
    permissions: ['member:update'],
    area: 'irmaos',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/central',
    label: 'Central VL6',
    description: 'Perfis da Central dos Irmãos.',
    group: 'Pessoas e Loja',
    permissions: ['memberCentral:manage'],
    area: 'irmaos',
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/irmaos/relatorio',
    label: 'Relatório de Irmãos',
    description: 'Listagens para impressão e exportação.',
    group: 'Pessoas e Loja',
    permissions: ['member:read'],
    area: 'irmaos',
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/familia',
    label: 'Filhos: filho ou filha',
    description: 'Sexo dos filhos, para o Chanceler escrever filho ou filha nos aniversários.',
    group: 'Pessoas e Loja',
    permissions: ['member:update'],
    area: 'irmaos',
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/honrarias',
    label: 'Honrarias',
    description: 'Galeria de Honra: o que está lançado e o que falta completar.',
    group: 'Pessoas e Loja',
    permissions: ['honor:read'],
    area: 'irmaos',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/irmaos/fotos',
    label: 'Fotos dos perfis',
    description: 'Várias fotos de uma vez, conferidas pelo nome antes de gravar.',
    group: 'Pessoas e Loja',
    permissions: ['member:update'],
    area: 'irmaos',
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/irmaos/duplicados',
    label: 'Revisão de Irmãos duplicados',
    description: 'Unificar cadastros repetidos.',
    group: 'Pessoas e Loja',
    permissions: ['member:manage'],
    area: 'irmaos',
    tier: 'avancado',
    section: 'Conferências e saneamento',
  },
  // ── Agenda ────────────────────────────────────────────────────────────
  {
    href: '/admin/novo/publicar/registrar',
    label: 'Registrar sessão ou evento',
    description: 'Cadastre o fato uma única vez.',
    group: 'Publicações e Agenda',
    permissions: ['event:create'],
    area: 'agenda',
    destaque: true,
    tier: 'rotina',
    entry: true,
  },
  {
    href: '/admin/conteudo/agenda',
    label: 'Agenda',
    description: 'Visão cronológica e controle de presença.',
    group: 'Publicações e Agenda',
    permissions: ['event:read'],
    area: 'agenda',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/agenda/locais',
    label: 'Locais dos eventos',
    description: 'Lista de locais do cadastro de eventos, com o Templo como padrão.',
    group: 'Publicações e Agenda',
    permissions: ['event:read'],
    area: 'agenda',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/agenda/revisao',
    label: 'Revisão de sessões',
    description: 'Sessões com dados incompletos.',
    group: 'Publicações e Agenda',
    permissions: ['event:manage'],
    area: 'agenda',
    destaque: true,
    tier: 'rotina',
  },
  // ── Comunicação ───────────────────────────────────────────────────────
  {
    href: '/admin/publicacoes',
    label: 'Publicações',
    description:
      'Lista única: acontecimentos, avisos, notícias, artes e Acervo, com o estado de cada um.',
    group: 'Publicações e Agenda',
    permissions: EDITORIAL_READ,
    area: 'comunicacao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/noticias',
    label: 'Notícias',
    description: 'Textos editoriais vinculados ao acontecimento.',
    group: 'Publicações e Agenda',
    permissions: ['news:read'],
    area: 'comunicacao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/avisos',
    label: 'Avisos',
    description: 'Comunicados aos Irmãos.',
    group: 'Publicações e Agenda',
    permissions: ['announcement:read'],
    area: 'comunicacao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/aviso-topo',
    label: 'Aviso do topo',
    description: 'Faixa temporária no topo do site público.',
    group: 'Publicações e Agenda',
    permissions: ['announcement:update'],
    area: 'comunicacao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/comunicacao',
    label: 'Comunicação',
    description: 'Fila de artes e publicações.',
    group: 'Publicações e Agenda',
    permissions: ['communication:manage'],
    area: 'comunicacao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/comunicacao/modelos',
    label: 'Modelos e artes',
    description: 'Modelos visuais de comunicação.',
    group: 'Publicações e Agenda',
    permissions: ['communication:manage'],
    area: 'comunicacao',
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/frases',
    label: 'Frases',
    description: 'Frases exibidas no Portal.',
    group: 'Publicações e Agenda',
    permissions: ['quote:read'],
    area: 'comunicacao',
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/links',
    label: 'Links úteis',
    description: 'Atalhos externos publicados aos Irmãos.',
    group: 'Publicações e Agenda',
    permissions: ['link:read'],
    area: 'comunicacao',
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/notificacoes/nova',
    label: 'Notificação pessoal',
    description: 'Mensagem direta a um Irmão.',
    group: 'Publicações e Agenda',
    permissions: ['notification:manage'],
    area: 'comunicacao',
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/noticias/comentarios',
    label: 'Moderação de comentários',
    description: 'Comentários das notícias.',
    group: 'Publicações e Agenda',
    permissions: ['news:manage'],
    area: 'comunicacao',
    tier: 'rotina',
  },
  // ── Memória ───────────────────────────────────────────────────────────
  {
    href: '/admin/acervo',
    label: 'Visão geral',
    description: 'Painel do Acervo.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveItem:read'],
    area: 'memoria',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/catalogacao',
    label: 'Catalogação',
    description: 'Fichas de catalogação.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveCatalog:read'],
    area: 'memoria',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/colecoes',
    label: 'Coleções',
    description: 'Agrupamentos temáticos.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveCollection:read'],
    area: 'memoria',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/exposicoes',
    label: 'Exposições',
    description: 'Mostras virtuais.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveExhibition:read'],
    area: 'memoria',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/contribuicoes',
    label: 'Contribuições',
    description: 'Envios dos Irmãos para revisar.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveContribution:manage'],
    area: 'memoria',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/relacoes',
    label: 'Relações do Acervo',
    description: 'Ligações entre itens e pessoas.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveRelation:read'],
    area: 'memoria',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/arquivos',
    label: 'Documentos',
    description: 'Documentos institucionais.',
    group: 'Acervo e Biblioteca',
    permissions: ['file:read'],
    area: 'memoria',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/galeria',
    label: 'Fotografias e vídeos',
    description: 'Álbuns da galeria.',
    group: 'Acervo e Biblioteca',
    permissions: ['gallery:read'],
    area: 'memoria',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/lixeira',
    label: 'Lixeira do Acervo',
    description: 'Restaurar itens excluídos.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveItem:delete'],
    area: 'memoria',
    tier: 'avancado',
    section: 'Lixeiras',
  },
  {
    href: '/admin/acervo/duplicidade',
    label: 'Conferência de mídias duplicadas',
    description: 'Arquivos repetidos no Acervo.',
    group: 'Acervo e Biblioteca',
    permissions: ['archiveMedia:manage'],
    area: 'memoria',
    tier: 'avancado',
    section: 'Conferências e saneamento',
  },
  // ── Biblioteca ────────────────────────────────────────────────────────
  {
    href: '/admin/acervo/biblioteca',
    label: 'Biblioteca',
    description: 'Catálogo da Biblioteca.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:read'],
    area: 'biblioteca',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/emprestimos',
    label: 'Fila de empréstimos',
    description: 'Circulação e devoluções.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/emprestimo-presencial',
    label: 'Empréstimo presencial',
    description: 'Atendimento de balcão.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/estantes',
    label: 'Estantes',
    description: 'Localização física das obras.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/etiquetas',
    label: 'Etiquetas QR',
    description: 'Impressão de etiquetas.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/baixas',
    label: 'Baixas da Biblioteca',
    description: 'Exemplares baixados.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/baixas/ocorrencias',
    label: 'Ocorrências de exemplares',
    description: 'Danos, perdas e reposições.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/downloads',
    label: 'Relatório de downloads',
    description: 'Obras digitais baixadas.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/biblioteca/lixeira',
    label: 'Lixeira da Biblioteca',
    description: 'Restaurar obras excluídas.',
    group: 'Acervo e Biblioteca',
    permissions: ['libraryItem:manage'],
    area: 'biblioteca',
    tier: 'avancado',
    section: 'Lixeiras',
  },
  // ── Conhecimento ──────────────────────────────────────────────────────
  {
    href: '/admin/conhecimento',
    label: 'Gestão do Conhecimento',
    description: 'Páginas, trilhas e materiais.',
    group: 'Conhecimento',
    permissions: ['knowledge:manage', 'tenant:manage'],
    area: 'conhecimento',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conhecimento/revisoes',
    label: 'Revisões e atividades',
    description: 'Conteúdos aguardando revisão.',
    group: 'Conhecimento',
    permissions: ['knowledge:manage', 'tenant:manage'],
    area: 'conhecimento',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conteudo/publicacoes-irmaos',
    label: 'Produções dos Irmãos',
    description: 'Fila do site e produções dos Irmãos.',
    group: 'Publicações e Agenda',
    permissions: ['memberCentral:manage'],
    area: 'conhecimento',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/conhecimento/relatorios',
    label: 'Relatórios autorizados',
    description: 'Indicadores de estudo.',
    group: 'Conhecimento',
    permissions: ['knowledge:manage', 'tenant:manage'],
    area: 'conhecimento',
    tier: 'rotina',
  },
  // ── VL6 Business ──────────────────────────────────────────────────────
  {
    href: '/admin/pessoas/business',
    label: 'VL6 Business',
    description: 'Páginas, vagas, currículos, denúncias e mutirão de cadastro.',
    group: 'Pessoas e Loja',
    permissions: ['member:manage'],
    area: 'business',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/negocios',
    label: 'Negócios antigos',
    description: 'Apagar os negócios antigos da Central (as empresas ficam no VL6 Business).',
    group: 'Pessoas e Loja',
    permissions: ['memberCentral:manage'],
    area: 'business',
    tier: 'rotina',
  },
  // ── Paramaçônicas ─────────────────────────────────────────────────────
  {
    href: '/admin/pessoas/paramaconicas',
    label: 'Paramaçônicas',
    description: 'Entidades paramaçônicas e seus membros.',
    group: 'Pessoas e Loja',
    permissions: ['paramasonicEntity:read'],
    area: 'paramaconicas',
    destaque: true,
    tier: 'rotina',
  },
  // ── Cripta ────────────────────────────────────────────────────────────
  {
    href: '/admin/cripta',
    label: 'Cripta',
    description: 'Assistente do ciclo da cerimônia.',
    group: 'Cripta',
    permissions: ['tenant:manage'],
    area: 'cripta',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/cripta/projetor',
    label: 'Projetor e cerimônias',
    description: 'Exibição em sessão.',
    group: 'Cripta',
    permissions: ['tenant:manage'],
    area: 'cripta',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/cripta/abertura-individual',
    label: 'Abertura individual',
    description: 'Entrega a um Irmão.',
    group: 'Cripta',
    permissions: ['tenant:manage'],
    area: 'cripta',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/cripta/manutencao',
    label: 'Manutenção da Cripta',
    description: 'Renovação, restauração e limpeza.',
    group: 'Manutenção',
    permissions: ['tenant:manage'],
    area: 'cripta',
    tier: 'avancado',
    section: 'Ensaios da Cripta',
  },
  {
    href: '/admin/cripta/demonstracao',
    label: 'Demonstração da Cripta',
    description: 'Ensaio sem dados reais.',
    group: 'Manutenção',
    permissions: ['tenant:manage'],
    area: 'cripta',
    tier: 'avancado',
    section: 'Ensaios da Cripta',
  },
  {
    href: '/admin/cripta/laboratorio',
    label: 'Laboratório da Cripta',
    description: 'Conferência técnica.',
    group: 'Manutenção',
    permissions: ['tenant:manage'],
    area: 'cripta',
    tier: 'avancado',
    section: 'Ensaios da Cripta',
  },
  // ── Administração ─────────────────────────────────────────────────────
  {
    href: '/admin/pessoas/usuarios',
    label: 'Acessos',
    description: 'Contas de login.',
    group: 'Pessoas e Loja',
    permissions: ['user:read'],
    area: 'administracao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/permissoes',
    label: 'Permissões',
    description: 'Papéis e permissões.',
    group: 'Pessoas e Loja',
    permissions: ['role:read'],
    area: 'administracao',
    destaque: true,
    tier: 'rotina',
  },
  // Métricas só para a Administração (`tenant:manage`, que o Venerável não
  // recebe); Auditoria também para Venerável, Secretário e Tesoureiro.
  {
    href: '/admin/metricas',
    label: 'Métricas',
    description: 'Acessos, visitas, exclusões e falhas num só lugar.',
    group: 'Métricas e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/configuracoes/auditoria',
    label: 'Auditoria',
    description: 'Quem mudou o quê, em qual tela e quando, com o antes e o depois.',
    group: 'Métricas e Auditoria',
    permissions: ['auditLog:read'],
    area: 'administracao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/configuracoes/geral',
    label: 'Configurações gerais',
    description: 'Dados e parâmetros do Portal.',
    group: 'Configurações e Auditoria',
    permissions: [],
    area: 'administracao',
    destaque: true,
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/loja',
    label: 'Loja',
    description: 'Identidade e dados institucionais.',
    group: 'Pessoas e Loja',
    permissions: ['branding:read'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/pessoas/perfis',
    label: 'Perfis da Gestão',
    description: 'Quem cuida de cada módulo: Secretário, Comunicação, Biblioteca, Acervo e outros.',
    group: 'Pessoas e Loja',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/configuracoes/integracoes',
    label: 'Integrações',
    description: 'Serviços conectados.',
    group: 'Configurações e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/metricas/acessos',
    label: 'Acessos do Portal',
    description: 'Telas mais abertas, horários, aparelhos e o último acesso de cada Irmão.',
    group: 'Métricas e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/metricas/site',
    label: 'Site vl6.com.br',
    description: 'Visitas, páginas mais vistas e de onde as pessoas chegam.',
    group: 'Métricas e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/metricas/falhas',
    label: 'Falhas',
    description: 'Erros do sistema e logins que não deram certo.',
    group: 'Métricas e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/acervo/metricas',
    label: 'Métricas do Acervo',
    description: 'Itens mais vistos e espaço ocupado por Gestão.',
    group: 'Métricas e Auditoria',
    permissions: ['tenant:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/configuracoes/termos-e-privacidade',
    label: 'Termos e privacidade',
    description: 'Documentos legais e aceites.',
    group: 'Configurações e Auditoria',
    permissions: ['legalDocument:manage'],
    area: 'administracao',
    tier: 'rotina',
  },
  {
    href: '/admin/configuracoes/manutencao',
    label: 'Manutenção',
    description: 'Rotinas técnicas de reconciliação.',
    group: 'Configurações e Auditoria',
    permissions: [],
    area: 'administracao',
    tier: 'avancado',
    section: 'Sistema',
  },
];

/**
 * Telas de criação e redirects que não precisam de entrada própria no menu:
 * são abertas a partir da tela-mãe indicada (botão "Novo…") ou apenas
 * redirecionam endereços antigos. O teste confere que a tela-mãe existe e
 * realmente aponta para a filha.
 */
export const ADMIN_CHILD_ROUTES: { href: string; parent: string }[] = [
  { href: '/admin/conteudo/agenda/novo', parent: '/admin/conteudo/agenda' },
  { href: '/admin/conteudo/avisos/novo', parent: '/admin/conteudo/avisos' },
  { href: '/admin/conteudo/noticias/nova', parent: '/admin/conteudo/noticias' },
  { href: '/admin/conteudo/frases/nova', parent: '/admin/conteudo/frases' },
  { href: '/admin/conteudo/links/novo', parent: '/admin/conteudo/links' },
  { href: '/admin/comunicacao/modelos/novo', parent: '/admin/comunicacao/modelos' },
  { href: '/admin/pessoas/irmaos/novo', parent: '/admin/novo/teste-irmao/comunidade' },
  { href: '/admin/pessoas/gestoes/cargos-repetidos', parent: '/admin/pessoas/gestoes' },
  { href: '/admin/pessoas/gestoes/nova', parent: '/admin/pessoas/gestoes' },
  { href: '/admin/acervo/arquivos/novo', parent: '/admin/acervo/arquivos' },
  { href: '/admin/acervo/biblioteca/novo', parent: '/admin/acervo/biblioteca' },
  { href: '/admin/acervo/catalogacao/nova', parent: '/admin/acervo/catalogacao' },
  { href: '/admin/acervo/colecoes/novo', parent: '/admin/acervo/colecoes' },
  { href: '/admin/acervo/exposicoes/novo', parent: '/admin/acervo/exposicoes' },
  { href: '/admin/acervo/galeria/novo', parent: '/admin/acervo/galeria' },
  { href: '/admin/acervo/relacoes/nova', parent: '/admin/acervo/relacoes' },
];

/** Raízes de área e endereços antigos que só redirecionam. */
export const ADMIN_REDIRECT_ROUTES: string[] = [
  '/admin',
  '/admin/publicar',
  '/admin/publicar/agora',
  '/admin/avancado',
  '/admin/enviar',
  '/admin/conteudo',
  '/admin/pessoas',
  '/admin/configuracoes',
  '/admin/cripta/inauguracao',
  '/admin/cripta/lacracao',
  '/admin/cripta/reabertura',
];

/** Páginas de navegação da Gestão VL6. */
export const ADMIN_HUB_ROUTES: string[] = ['/admin/novo'];

export const ADMIN_ADVANCED_SECTIONS: AdminAdvancedSection[] = [
  'Migrações e reconciliações',
  'Conferências e saneamento',
  'Lixeiras',
  'Diagnóstico',
  'Ensaios da Cripta',
  'Sistema',
];
