/**
 * O que entra e o que não entra na cópia de segurança do banco
 * (01/01/2027, aprovado por Luís: a cópia levava só 26 das coleções e
 * deixava de fora família, perfil profissional, honrarias, Acervo,
 * empréstimos, Conhecimento, Business, biografias e aceites).
 *
 * Coleção nova no código precisa entrar em uma das duas listas: o teste
 * `colecoes-do-backup.test.ts` falha enquanto isso não for decidido.
 */
export const COLECOES_DO_BACKUP: readonly string[] = [
  // Loja, contas e permissões
  'tenants',
  'tenantBranding',
  'tenantSettings',
  'users',
  'roles',
  // Irmãos, família e trajetória
  'members',
  'memberPositionHistory',
  'memberSituationHistory',
  'memberTitles',
  'memberCentralProfiles',
  'familyPersons',
  'familyRelationships',
  'personFraternalRecords',
  'philosophicalJourneys',
  'honors',
  'publicBiographies',
  'biographyFamilySubmissions',
  'celebracaoMensagensV1',
  // Gestões e Comissões
  'boardTerms',
  'boardPositionAssignments',
  'committees',
  // Paramaçônicas
  'paramasonicEntities',
  'paramasonicEntityMembers',
  'paramasonicEntityPositions',
  // Agenda
  'events',
  'eventAttendance',
  'eventLocations',
  // Comunicação
  'news',
  'newsComments',
  'announcements',
  'inspirationalQuotes',
  'artTemplates',
  'publications',
  'notifications',
  'notificationPreferences',
  'links',
  'linkFavorites',
  'linkSuggestions',
  // Memória
  'archiveItems',
  'archiveMedia',
  'archiveCatalogEntries',
  'archiveCollections',
  'archiveContributions',
  'archiveExhibitions',
  'archiveRelations',
  'constellationViews',
  'constellationViewRevisions',
  'mediaAssets',
  'galleryAlbums',
  'galleryMedia',
  'fileCategories',
  'files',
  // Biblioteca
  'libraryCategories',
  'libraryItems',
  'libraryFavorites',
  'libraryCopies',
  'libraryShelves',
  'libraryLoans',
  'libraryLoanEvents',
  'libraryOccurrences',
  'libraryReviews',
  'libraryInteractions',
  // Conhecimento
  'knowledgeCourses',
  'knowledgeVersions',
  'knowledgeAssets',
  'knowledgeProgress',
  'knowledgeAttempts',
  'memberPublications',
  // VL6 Business
  'businessPages',
  'businessActivities',
  'businessJobs',
  'businessApplications',
  'businessResumes',
  'businessReports',
  'businessCategories',
  'businessStats',
  // Autorizações, Termos e histórico
  'publicationSettings',
  'publicationConsents',
  'legalDocumentVersions',
  'legalDocumentAcceptances',
  'auditLogs',
];

/** Fica fora de propósito, com o motivo. */
export const FORA_DO_BACKUP: Readonly<Record<string, string>> = {
  apiKeys: 'Chaves de acesso: recria-se uma nova, não se copia segredo.',
  googleCalendarConnections:
    'Guarda a autorização da conta Google do Irmão; basta conectar de novo.',
  googleCalendarEvents: 'Espelho da agenda Google do Irmão, refeito pela sincronização.',
  googleEventSyncLinks: 'Ligação técnica com a agenda Google, refeita pela sincronização.',
  calendarFeedTokens: 'Código do link de agenda do Irmão; gera-se outro.',
  tenantDomainVerifications: 'Código de conferência do domínio, sem dado da Loja.',
  personalEvents:
    'Compromissos particulares: só o próprio Irmão vê, e a cópia fica com a Administração.',
  personalTasks: 'Tarefas particulares: só o próprio Irmão vê, e a cópia fica com a Administração.',
  personalNotes:
    'Anotações particulares: só o próprio Irmão vê, e a cópia fica com a Administração.',
  accessDaily: 'Métricas de uso: têm prazo de guarda próprio e ficam no Wix.',
  accessLogs: 'Métricas de uso: têm prazo de guarda próprio e ficam no Wix.',
  memberAccess: 'Métricas de uso: têm prazo de guarda próprio e ficam no Wix.',
  loginFailures: 'Falhas de login: registro de segurança com prazo de guarda próprio.',
  systemJobs: 'Marcas internas das rotinas automáticas.',
};

/** As cartas e o depósito da Cripta têm custódia própria e sigilosa. */
export function ehColecaoDaCripta(nome: string): boolean {
  return /^cripta/i.test(nome) || nome === 'letters' || nome === 'physicalChecks';
}
