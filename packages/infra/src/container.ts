import {
  BusinessService,
  type BaseEntity,
  type BusinessActivity,
  type BusinessApplication,
  type BusinessCategory,
  type BusinessJob,
  type BusinessPage,
  type BusinessReport,
  type BusinessResume,
  type IBusinessCrudRepository,
  AddGalleryMediaUseCase,
  AddLibraryItemUseCase,
  AssignBoardPositionUseCase,
  RemoveBoardPositionUseCase,
  RenameBoardPositionCargoUseCase,
  ImportHistoricalBoardTermsUseCase,
  DedupeMemberPositionHistoryUseCase,
  BackfillMestreInstaladoTitlesUseCase,
  AuditBoardTermCoverageUseCase,
  ListDuplicateMembersUseCase,
  MergeDuplicateMembersUseCase,
  AssignRoleUseCase,
  SyncSystemRolePermissionsUseCase,
  AuthenticateApiKeyUseCase,
  AuthenticateUserUseCase,
  BootstrapPlatformAdminUseCase,
  BootstrapTenantAdminUseCase,
  ClaimMemberAccountUseCase,
  ConfirmAttendanceUseCase,
  CreateAnnouncementUseCase,
  UpdateAnnouncementUseCase,
  DeleteAnnouncementUseCase,
  HardDeleteAnnouncementUseCase,
  ListConcludedAnnouncementsUseCase,
  ListAllActiveAnnouncementsUseCase,
  CreateInspirationalQuoteUseCase,
  UpdateInspirationalQuoteUseCase,
  ToggleInspirationalQuoteActiveUseCase,
  ListAllInspirationalQuotesUseCase,
  ListActiveInspirationalQuotesUseCase,
  DeleteInspirationalQuoteUseCase,
  HardDeleteInspirationalQuoteUseCase,
  ListConcludedInspirationalQuotesUseCase,
  DeleteEventUseCase,
  HardDeleteEventUseCase,
  ListConcludedEventsUseCase,
  DeleteNewsUseCase,
  HardDeleteNewsUseCase,
  ListConcludedNewsUseCase,
  CreateApiKeyUseCase,
  CreateArchiveCollectionUseCase,
  UpdateArchiveCollectionUseCase,
  PublishArchiveCollectionUseCase,
  ListArchiveCollectionsUseCase,
  ListPublishedArchiveCollectionsUseCase,
  GetArchiveCollectionBySlugUseCase,
  CreateArchiveRelationUseCase,
  ListArchiveRelationsUseCase,
  GetConstellationRootsUseCase,
  ExpandConstellationNodeUseCase,
  CreateConstellationViewUseCase,
  UpdateConstellationViewUseCase,
  DeleteConstellationViewUseCase,
  ListMyConstellationViewsUseCase,
  GetConstellationViewUseCase,
  ListConstellationViewRevisionsUseCase,
  RestoreConstellationViewRevisionUseCase,
  ListRelationsForNodeUseCase,
  SoftDeleteArchiveRelationUseCase,
  CreateArchiveExhibitionUseCase,
  UpdateArchiveExhibitionUseCase,
  PublishArchiveExhibitionUseCase,
  ListArchiveExhibitionsUseCase,
  ListPublishedArchiveExhibitionsUseCase,
  GetArchiveExhibitionBySlugUseCase,
  UpsertArchiveCatalogEntryUseCase,
  PublishArchiveCatalogEntryUseCase,
  ListArchiveCatalogEntriesUseCase,
  GetArchiveCatalogEntryByOrigemIdUseCase,
  SubmitArchiveContributionUseCase,
  ListMyArchiveContributionsUseCase,
  ListArchiveContributionsUseCase,
  ModerateArchiveContributionUseCase,
  CreateArchiveItemUseCase,
  CreateInitiationArchiveItemUseCase,
  CreateElevationArchiveItemUseCase,
  CreateExaltationArchiveItemUseCase,
  RemoveMemberFromCeremonyArchiveItemUseCase,
  RegisterMediaAssetUseCase,
  AttachMediaToArchiveItemUseCase,
  SetArchiveItemCoverUseCase,
  SetArchiveItemInstagramLinkUseCase,
  SoftDeleteArchiveItemUseCase,
  MergeArchiveItemsUseCase,
  RestoreArchiveItemUseCase,
  UpdateArchiveMediaBatchUseCase,
  ReorderArchiveMediaUseCase,
  SoftDeleteArchiveMediaUseCase,
  RestoreArchiveMediaUseCase,
  PublishArchiveItemUseCase,
  UnpublishArchiveItemUseCase,
  MigrateGalleryAlbumUseCase,
  ScheduleArchiveItemPublicationUseCase,
  PublishScheduledArchiveItemsUseCase,
  SetArchiveMediaPosterUseCase,
  ListDuplicateMediaAssetsUseCase,
  MigrateFileAssetUseCase,
  MigrateLibraryItemUseCase,
  RecordArchiveMediaViewUseCase,
  ListMostViewedArchiveItemsUseCase,
  GetStorageUsageByBoardTermUseCase,
  GetArchiveMediaCountsByEventUseCase,
  SearchFamilyPersonCandidatesUseCase,
  CreateFamilyPersonUseCase,
  UpdateFamilyPersonUseCase,
  DecideFamilyPersonLinkUseCase,
  CreateFamilyRelationshipUseCase,
  ConfirmFamilyRelationshipUseCase,
  DeclineFamilyRelationshipUseCase,
  SoftDeleteFamilyRelationshipUseCase,
  UpdateFamilyRelationshipLabelUseCase,
  DeleteFamilyPersonUseCase,
  DeriveFamilyKinshipsUseCase,
  ListOwnerFamilyNetworkUseCase,
  FindSharedFamilyPersonsUseCase,
  CreatePersonFraternalRecordUseCase,
  ListParamasonicDirectoryUseCase,
  ListParamasonicMemberDirectoryUseCase,
  EnsureParamasonicRoleUseCase,
  EnsureBibliotecarioRoleUseCase,
  BackfillFraternidadeFemininaUseCase,
  SyncSpousesToParamasonicEntityUseCase,
  CreateParamasonicEntityUseCase,
  UpdateParamasonicEntityUseCase,
  UpdateParamasonicEntitySitePageUseCase,
  ListParamasonicEntitiesUseCase,
  GetParamasonicEntityUseCase,
  SoftDeleteParamasonicEntityUseCase,
  AddParamasonicEntityMemberUseCase,
  ListParamasonicEntityMembersUseCase,
  ListAllParamasonicEntityMembersUseCase,
  RemoveParamasonicEntityMemberUseCase,
  UpdateParamasonicEntityMemberUseCase,
  CreateParamasonicEntityPositionUseCase,
  ListParamasonicEntityPositionsUseCase,
  RemoveParamasonicEntityPositionUseCase,
  ImportDemolayChapterRosterUseCase,
  CrossReferenceDemolayRosterUseCase,
  FindBoardTermForDateUseCase,
  CreateBoardTermUseCase,
  UpdateBoardTermUseCase,
  NormalizeBoardTermNamesUseCase,
  CreateCommitteeUseCase,
  CreateEventUseCase,
  SeedSessionClassificationUseCase,
  ListSessionsPendingReviewUseCase,
  ReclassifySessionUseCase,
  UpdateEventUseCase,
  CreatePersonalEventUseCase,
  UpdatePersonalEventUseCase,
  DeletePersonalEventUseCase,
  ListMyPersonalEventsUseCase,
  CreatePersonalTaskUseCase,
  TogglePersonalTaskUseCase,
  DeletePersonalTaskUseCase,
  ListMyPersonalTasksUseCase,
  CreatePersonalNoteUseCase,
  UpdatePersonalNoteUseCase,
  DeletePersonalNoteUseCase,
  ListMyPersonalNotesUseCase,
  UpsertPersonalEventNoteUseCase,
  ListEventsInRangeUseCase,
  CreateFileAssetUseCase,
  CreateFileCategoryUseCase,
  RegisterMemberTitleUseCase,
  ListMemberTitlesUseCase,
  RemoveMemberTitleUseCase,
  RegisterHonorUseCase,
  ListHonorsUseCase,
  ListHonorGalleryUseCase,
  RemoveHonorUseCase,
  RegisterPhilosophicalJourneyUseCase,
  ListPhilosophicalJourneysUseCase,
  RemovePhilosophicalJourneyUseCase,
  CreateGalleryAlbumUseCase,
  DeleteGalleryAlbumUseCase,
  CreateLibraryCategoryUseCase,
  ListEventLocationsUseCase,
  CreateEventLocationUseCase,
  UpdateEventLocationUseCase,
  ArchiveEventLocationUseCase,
  CreateLinkUseCase,
  UpdateLinkUseCase,
  SetLinkActiveUseCase,
  MoveLinkUseCase,
  ToggleLinkFavoriteUseCase,
  ListMyLinkFavoritesUseCase,
  SubmitLinkSuggestionUseCase,
  ListPendingLinkSuggestionsUseCase,
  ApproveLinkSuggestionUseCase,
  RejectLinkSuggestionUseCase,
  CreateNewsCommentUseCase,
  CreateNewsUseCase,
  CreateTenantUseCase,
  GetActiveBoardUseCase,
  GetPublicBoardUseCase,
  GetPublicMemberProfileUseCase,
  InviteUserUseCase,
  ListActiveAnnouncementsUseCase,
  ListActiveLinksUseCase,
  ListAllAnnouncementsUseCase,
  ListAllEventsUseCase,
  ListAllFileAssetsUseCase,
  ListAllLibraryItemsUseCase,
  ListAllLinksUseCase,
  ListAllNewsUseCase,
  ListAllTenantsUseCase,
  ListApiKeysUseCase,
  ListApprovedNewsCommentsUseCase,
  ListAuditLogUseCase,
  ListBoardTermsUseCase,
  ListBusinessSubmissionsUseCase,
  ListCentralProfilesAdminViewUseCase,
  ListCommitteesByGestaoUseCase,
  ListEventAttendeesUseCase,
  ListFileCategoriesUseCase,
  ListGalleryAlbumsUseCase,
  ListGalleryMediaByAlbumUseCase,
  ListLibraryCategoriesUseCase,
  ListLibraryItemsByCategoryUseCase,
  ListMyCommitteesUseCase,
  ListMyFavoritesUseCase,
  ListMyNotificationsUseCase,
  ListPendingNewsCommentsUseCase,
  ListPublishedFilesByCategoryUseCase,
  ListPublishedNewsUseCase,
  ListRolesUseCase,
  ListUpcomingEventsUseCase,
  ListUsersUseCase,
  MarkNotificationAsReadUseCase,
  MarkNotificationAsUnreadUseCase,
  ToggleNotificationImportantUseCase,
  ToggleNotificationArchivedUseCase,
  AcknowledgeNotificationUseCase,
  ArchiveExpiredNotificationsUseCase,
  PurgeExpiredNotificationsUseCase,
  DeleteReadNotificationUseCase,
  DeleteAllReadNotificationsUseCase,
  SendTargetedNotificationUseCase,
  DeleteMyAccountUseCase,
  ModerateNewsCommentUseCase,
  NotifyRecipientUseCase,
  PublishAnnouncementUseCase,
  PublishFileAssetUseCase,
  PublishNewsUseCase,
  PublishPalavraDoVeneravelUseCase,
  ReactivateCentralProfileUseCase,
  RecordAuditEntryUseCase,
  RecordFileDownloadUseCase,
  RecordFileViewUseCase,
  RecordLibraryDownloadUseCase,
  RecordLibraryViewUseCase,
  RegisterMemberUseCase,
  RegisterMemberSituationUseCase,
  PreviewActiveMembersReconciliationUseCase,
  ApplyActiveMembersReconciliationUseCase,
  EditMemberSituationRecordUseCase,
  SeedMemberSituationHistoryUseCase,
  BackfillDataFalecimentoUseCase,
  BackfillArchiveBoardTermLinksUseCase,
  BackfillConjugeEstadoCivilUseCase,
  DedupeMemberChildrenUseCase,
  SeedInitiationArchiveItemsUseCase,
  SeedElevationArchiveItemsUseCase,
  SeedExaltationArchiveItemsUseCase,
  RequestDomainVerificationUseCase,
  ResolveTenantByHostUseCase,
  RevokeApiKeyUseCase,
  SearchDirectoryUseCase,
  SearchMembersUseCase,
  ListUpcomingAnniversariesUseCase,
  ImportBirthdayDataUseCase,
  VerifyBirthdayDataUseCase,
  ImportConsolidatedReportUseCase,
  SetTenantActiveUseCase,
  SetUserStatusUseCase,
  SoftDeleteFileAssetUseCase,
  SoftDeleteMemberUseCase,
  ReviewBusinessSubmissionUseCase,
  MigrateMemberEmpresaToNegociosUseCase,
  FindColleaguesByCnpjUseCase,
  SuspendCentralProfileUseCase,
  ToggleLibraryFavoriteUseCase,
  DefinirGrauInformadoUseCase,
  UnificarContatosDoIrmaoUseCase,
  UnificarGrauFilosoficoUseCase,
  UnificarTrabalhoDoIrmaoUseCase,
  UpdateCentralProfileUseCase,
  UpdateMemberCentralProfileAssistedUseCase,
  RecordMemberProfileConsentUseCase,
  RevokeMemberProfileConsentUseCase,
  PublishMemberProfileBlocksUseCase,
  UpdateCommitteeUseCase,
  UpdateFileAssetUseCase,
  UpdateMemberUseCase,
  UpdateMemberMemorialMessageUseCase,
  SavePublicBiographyUseCase,
  CreateBiographyFamilyLinkUseCase,
  GetBiographyFamilyFormUseCase,
  SubmitBiographyFamilyFormUseCase,
  ReviewBiographyFamilySubmissionUseCase,
  ListHistoricalVenerableMembersUseCase,
  SaveMemberPublicationUseCase,
  DecidePublicationSiteUseCase,
  SetPublicationSituationUseCase,
  ListMemberPublicationsUseCase,
  ListPublicSitePublicationsUseCase,
  UpdateMyPhotoUseCase,
  UpdateMyProfileUseCase,
  UpdateNewsUseCase,
  UpdateNotificationPreferenceUseCase,
  UpdatePublicationSettingsUseCase,
  UpdateTenantBrandingUseCase,
  UpdateHeroPhotoUseCase,
  UpdateTenantSettingsUseCase,
  VerifyDomainUseCase,
  WithdrawFromDirectoryUseCase,
  StartGoogleConnectionUseCase,
  CompleteGoogleConnectionUseCase,
  DisconnectGoogleCalendarUseCase,
  LoadGoogleEventsUseCase,
  SyncVl6EventToGoogleUseCase,
  SyncVl6EventToAllConnectedUsersUseCase,
  SyncPersonalEventToGoogleUseCase,
  UpdateGoogleEventUseCase,
  DeleteOrCancelGoogleEventUseCase,
  UpdateGoogleCalendarPreferencesUseCase,
  CreateArtTemplateUseCase,
  UpdateArtTemplateUseCase,
  DeleteArtTemplateUseCase,
  ListArtTemplatesUseCase,
  CreatePublicationFromEventUseCase,
  CreatePublicationFromBirthdayUseCase,
  GeneratePublicationAssetUseCase,
  ApprovePublicationUseCase,
  MarkPublicationAsPublishedUseCase,
  ArchivePublicationUseCase,
  ListPublicationsUseCase,
  UpdatePublicationUseCase,
  PublishLegalDocumentVersionUseCase,
  ListLegalDocumentVersionsUseCase,
  GetLegalAcceptanceStatusUseCase,
  RecordLegalAcceptanceUseCase,
  ListLegalAcceptanceOverviewUseCase,
  ListLegalAcceptanceHistoryForUserUseCase,
} from '@vl6/domain';
import { withAudit } from './audit/with-audit';
import { NodeDnsResolver } from './dns/node-dns-resolver';
import { getAdminFirestore } from './firebase/admin-app';
import { NodeApiKeyGenerator } from './security/node-api-key-generator';
import { FirestoreAnnouncementRepository } from './firestore/repositories/announcement.repository';
import { FirestoreInspirationalQuoteRepository } from './firestore/repositories/inspirational-quote.repository';
import { FirestoreApiKeyRepository } from './firestore/repositories/api-key.repository';
import { FirestoreArchiveCollectionRepository } from './firestore/repositories/archive-collection.repository';
import { FirestoreArchiveRelationRepository } from './firestore/repositories/archive-relation.repository';
import { FirestoreConstellationViewRepository } from './firestore/repositories/constellation-view.repository';
import { FirestoreConstellationViewRevisionRepository } from './firestore/repositories/constellation-view-revision.repository';
import { FirestoreArchiveExhibitionRepository } from './firestore/repositories/archive-exhibition.repository';
import { FirestoreArchiveCatalogEntryRepository } from './firestore/repositories/archive-catalog-entry.repository';
import { FirestoreArchiveContributionRepository } from './firestore/repositories/archive-contribution.repository';
import { FirestoreArchiveItemRepository } from './firestore/repositories/archive-item.repository';
import { FirestoreMediaAssetRepository } from './firestore/repositories/media-asset.repository';
import { FirestoreArchiveMediaRepository } from './firestore/repositories/archive-media.repository';
import { FirestoreFamilyPersonRepository } from './firestore/repositories/family-person.repository';
import { FirestoreFamilyRelationshipRepository } from './firestore/repositories/family-relationship.repository';
import { FirestorePersonFraternalRecordRepository } from './firestore/repositories/person-fraternal-record.repository';
import { FirestoreParamasonicEntityRepository } from './firestore/repositories/paramasonic-entity.repository';
import { FirestoreParamasonicEntityMemberRepository } from './firestore/repositories/paramasonic-entity-member.repository';
import { FirestoreParamasonicEntityPositionRepository } from './firestore/repositories/paramasonic-entity-position.repository';
import { FirestoreAuditLogRepository } from './firestore/repositories/audit-log.repository';
import { FirestoreBoardPositionAssignmentRepository } from './firestore/repositories/board-position-assignment.repository';
import { FirestoreBoardTermRepository } from './firestore/repositories/board-term.repository';
import { FirestoreCommitteeRepository } from './firestore/repositories/committee.repository';
import { FirestoreEventRepository } from './firestore/repositories/event.repository';
import { FirestoreEventAttendanceRepository } from './firestore/repositories/event-attendance.repository';
import { FirestorePersonalEventRepository } from './firestore/repositories/personal-event.repository';
import { FirestorePersonalTaskRepository } from './firestore/repositories/personal-task.repository';
import { FirestorePersonalNoteRepository } from './firestore/repositories/personal-note.repository';
import { FirestoreFileAssetRepository } from './firestore/repositories/file-asset.repository';
import { FirestoreFileCategoryRepository } from './firestore/repositories/file-category.repository';
import { FirestoreMemberTitleRepository } from './firestore/repositories/member-title.repository';
import { FirestoreHonorRepository } from './firestore/repositories/honor.repository';
import { FirestorePhilosophicalJourneyRepository } from './firestore/repositories/philosophical-journey.repository';
import { FirestoreGalleryAlbumRepository } from './firestore/repositories/gallery-album.repository';
import { FirestoreGalleryMediaRepository } from './firestore/repositories/gallery-media.repository';
import { FirestoreGoogleCalendarConnectionRepository } from './firestore/repositories/google-calendar-connection.repository';
import { FirestoreGoogleEventSyncLinkRepository } from './firestore/repositories/google-event-sync-link.repository';
import { FirestoreGoogleCalendarEventCacheRepository } from './firestore/repositories/google-calendar-event-cache.repository';
import { FirestoreLibraryCategoryRepository } from './firestore/repositories/library-category.repository';
import { FirestoreEventLocationRepository } from './firestore/repositories/event-location.repository';
import { FirestorePublicBiographyRepository } from './firestore/repositories/public-biography.repository';
import { FirestoreMemberPublicationRepository } from './firestore/repositories/member-publication.repository';
import { FirestoreBiographyFamilySubmissionRepository } from './firestore/repositories/biography-family-submission.repository';
import { FirestoreLibraryFavoriteRepository } from './firestore/repositories/library-favorite.repository';
import { FirestoreLibraryItemRepository } from './firestore/repositories/library-item.repository';
import { FirestoreLibraryCirculationRepository } from './firestore/repositories/library-circulation.repository';
import { FirestoreLinkRepository } from './firestore/repositories/link.repository';
import { FirestoreLinkFavoriteRepository } from './firestore/repositories/link-favorite.repository';
import { FirestoreLinkSuggestionRepository } from './firestore/repositories/link-suggestion.repository';
import { FirestoreMemberCentralProfileRepository } from './firestore/repositories/member-central-profile.repository';
import { FirestoreMemberPositionHistoryRepository } from './firestore/repositories/member-position-history.repository';
import { FirestoreMemberSituationRecordRepository } from './firestore/repositories/member-situation-record.repository';
import { FirestoreMemberRepository } from './firestore/repositories/member.repository';
import { FirestoreNewsCommentRepository } from './firestore/repositories/news-comment.repository';
import { FirestoreNewsRepository } from './firestore/repositories/news.repository';
import { FirestoreNotificationRepository } from './firestore/repositories/notification.repository';
import { FirestoreArtTemplateRepository } from './firestore/repositories/art-template.repository';
import { FirestorePublicationRepository } from './firestore/repositories/publication.repository';
import { FirestoreNotificationPreferenceRepository } from './firestore/repositories/notification-preference.repository';
import { FirestorePublicationConsentRepository } from './firestore/repositories/publication-consent.repository';
import { FirestorePublicationSettingsRepository } from './firestore/repositories/publication-settings.repository';
import { FirestoreRoleRepository } from './firestore/repositories/role.repository';
import { FirestoreTenantRepository } from './firestore/repositories/tenant.repository';
import { FirestoreTenantBrandingRepository } from './firestore/repositories/tenant-branding.repository';
import { FirestoreTenantDomainVerificationRepository } from './firestore/repositories/tenant-domain-verification.repository';
import { FirestoreTenantSettingsRepository } from './firestore/repositories/tenant-settings.repository';
import { FirestoreUserRepository } from './firestore/repositories/user.repository';
import { FirestoreLegalDocumentVersionRepository } from './firestore/repositories/legal-document-version.repository';
import { FirestoreLegalDocumentAcceptanceRepository } from './firestore/repositories/legal-document-acceptance.repository';
import { SystemClock } from './adapters/system-clock';
import {
  BUSINESS_COLLECTIONS,
  FirestoreBusinessCrudRepository,
  FirestoreBusinessStatsRepository,
} from './firestore/repositories/business.repository';
import { FirestoreIdGenerator } from './adapters/firestore-id-generator';
import { NodeHasher } from './adapters/node-hasher';
import { NoopNotificationGateway } from './adapters/noop-notification-gateway';
import { AesGcmCipher } from './security/aes-gcm-cipher';
import { HmacOAuthStateSigner } from './security/hmac-oauth-state-signer';
import { GoogleCalendarService } from './google/google-calendar-service';

/**
 * Composition root do servidor — instancia repositórios Firestore reais e os
 * injeta nos casos de uso do domínio. Único lugar da aplicação que conhece
 * simultaneamente `packages/domain` (interfaces) e `packages/infra`
 * (implementações); toda Server Action / Route Handler consome apenas isto,
 * nunca importa um repositório Firestore diretamente.
 */
export function createServerContainer() {
  const db = getAdminFirestore();

  const clock = new SystemClock();
  const idGenerator = new FirestoreIdGenerator(db);
  const auditLogRepository = new FirestoreAuditLogRepository(db);
  const auditDeps = { auditLogRepository, clock, idGenerator };
  const hasher = new NodeHasher();

  // Integração Google Calendar — cada método lança `IntegrationNotConfiguredError`
  // (capturado pelos use cases) quando as env vars `GOOGLE_*` não existem
  // neste ambiente; a criação destes adapters nunca falha por si só.
  const tokenCipher = new AesGcmCipher();
  const oAuthStateSigner = new HmacOAuthStateSigner();
  const googleCalendarService = new GoogleCalendarService();

  // As 8 coleções que a extinta Cloud Function `onEntityAudited` cobria
  // (docs/architecture/06 §6.7) — `withAudit` registra create/update/
  // delete/restore automaticamente, sem cada caso de uso precisar lembrar.
  const repositories = {
    tenant: new FirestoreTenantRepository(db),
    tenantBranding: new FirestoreTenantBrandingRepository(db),
    tenantSettings: new FirestoreTenantSettingsRepository(db),
    tenantDomainVerification: new FirestoreTenantDomainVerificationRepository(db),
    user: withAudit(new FirestoreUserRepository(db), 'users', auditDeps),
    role: withAudit(new FirestoreRoleRepository(db), 'roles', auditDeps),
    member: withAudit(new FirestoreMemberRepository(db), 'members', auditDeps),
    // Histórico de cargos auditado (20/12/2026): a limpeza de cargos
    // repetidos apaga e une registros, e a Auditoria guarda o valor anterior.
    memberPositionHistory: withAudit(
      new FirestoreMemberPositionHistoryRepository(db),
      'memberPositionHistory',
      auditDeps,
    ),
    memberSituationRecord: withAudit(
      new FirestoreMemberSituationRecordRepository(db),
      'memberSituationHistory',
      auditDeps,
    ),
    boardTerm: withAudit(new FirestoreBoardTermRepository(db), 'boardTerms', auditDeps),
    boardPositionAssignment: withAudit(
      new FirestoreBoardPositionAssignmentRepository(db),
      'boardPositionAssignments',
      auditDeps,
    ),
    committee: withAudit(new FirestoreCommitteeRepository(db), 'committees', auditDeps),
    news: withAudit(new FirestoreNewsRepository(db), 'news', auditDeps),
    announcement: withAudit(new FirestoreAnnouncementRepository(db), 'announcements', auditDeps),
    inspirationalQuote: withAudit(
      new FirestoreInspirationalQuoteRepository(db),
      'inspirationalQuotes',
      auditDeps,
    ),
    auditLog: auditLogRepository,
    fileCategory: new FirestoreFileCategoryRepository(db),
    memberTitle: new FirestoreMemberTitleRepository(db),
    honor: new FirestoreHonorRepository(db),
    philosophicalJourney: withAudit(
      new FirestorePhilosophicalJourneyRepository(db),
      'philosophicalJourneys',
      auditDeps,
    ),
    fileAsset: withAudit(new FirestoreFileAssetRepository(db), 'fileAssets', auditDeps),
    libraryCategory: new FirestoreLibraryCategoryRepository(db),
    libraryItem: withAudit(new FirestoreLibraryItemRepository(db), 'libraryItems', auditDeps),
    libraryFavorite: new FirestoreLibraryFavoriteRepository(db),
    libraryCirculation: new FirestoreLibraryCirculationRepository(db),
    event: withAudit(new FirestoreEventRepository(db), 'events', auditDeps),
    eventLocation: withAudit(new FirestoreEventLocationRepository(db), 'eventLocations', auditDeps),
    publicBiography: withAudit(
      new FirestorePublicBiographyRepository(db),
      'publicBiographies',
      auditDeps,
    ),
    biographyFamilySubmission: withAudit(
      new FirestoreBiographyFamilySubmissionRepository(db),
      'biographyFamilySubmissions',
      auditDeps,
    ),
    memberPublication: withAudit(
      new FirestoreMemberPublicationRepository(db),
      'memberPublications',
      auditDeps,
    ),
    eventAttendance: new FirestoreEventAttendanceRepository(db),
    personalEvent: new FirestorePersonalEventRepository(db),
    personalTask: new FirestorePersonalTaskRepository(db),
    personalNote: new FirestorePersonalNoteRepository(db),
    googleCalendarConnection: new FirestoreGoogleCalendarConnectionRepository(db),
    googleEventSyncLink: new FirestoreGoogleEventSyncLinkRepository(db),
    googleCalendarEventCache: new FirestoreGoogleCalendarEventCacheRepository(db),
    notification: new FirestoreNotificationRepository(db),
    notificationPreference: new FirestoreNotificationPreferenceRepository(db),
    artTemplate: withAudit(new FirestoreArtTemplateRepository(db), 'artTemplates', auditDeps),
    publication: withAudit(new FirestorePublicationRepository(db), 'publications', auditDeps),
    link: withAudit(new FirestoreLinkRepository(db), 'links', auditDeps),
    linkFavorite: new FirestoreLinkFavoriteRepository(db),
    linkSuggestion: new FirestoreLinkSuggestionRepository(db),
    galleryAlbum: withAudit(new FirestoreGalleryAlbumRepository(db), 'galleryAlbums', auditDeps),
    galleryMedia: withAudit(new FirestoreGalleryMediaRepository(db), 'galleryMedia', auditDeps),
    newsComment: new FirestoreNewsCommentRepository(db),
    apiKey: new FirestoreApiKeyRepository(db),
    memberCentralProfile: withAudit(
      new FirestoreMemberCentralProfileRepository(db),
      'memberCentralProfiles',
      auditDeps,
    ),
    publicationSettings: withAudit(
      new FirestorePublicationSettingsRepository(db),
      'publicationSettings',
      auditDeps,
    ),
    publicationConsent: new FirestorePublicationConsentRepository(db),
    archiveCollection: withAudit(
      new FirestoreArchiveCollectionRepository(db),
      'archiveCollections',
      auditDeps,
    ),
    constellationView: withAudit(
      new FirestoreConstellationViewRepository(db),
      'constellationViews',
      auditDeps,
    ),
    constellationViewRevision: new FirestoreConstellationViewRevisionRepository(db),
    archiveRelation: withAudit(
      new FirestoreArchiveRelationRepository(db),
      'archiveRelations',
      auditDeps,
    ),
    archiveExhibition: withAudit(
      new FirestoreArchiveExhibitionRepository(db),
      'archiveExhibitions',
      auditDeps,
    ),
    archiveCatalogEntry: withAudit(
      new FirestoreArchiveCatalogEntryRepository(db),
      'archiveCatalogEntries',
      auditDeps,
    ),
    archiveContribution: withAudit(
      new FirestoreArchiveContributionRepository(db),
      'archiveContributions',
      auditDeps,
    ),
    archiveItem: withAudit(new FirestoreArchiveItemRepository(db), 'archiveItems', auditDeps),
    mediaAsset: withAudit(new FirestoreMediaAssetRepository(db), 'mediaAssets', auditDeps),
    archiveMedia: withAudit(new FirestoreArchiveMediaRepository(db), 'archiveMedia', auditDeps),
    familyPerson: withAudit(new FirestoreFamilyPersonRepository(db), 'familyPersons', auditDeps),
    familyRelationship: withAudit(
      new FirestoreFamilyRelationshipRepository(db),
      'familyRelationships',
      auditDeps,
    ),
    personFraternalRecord: withAudit(
      new FirestorePersonFraternalRecordRepository(db),
      'personFraternalRecords',
      auditDeps,
    ),
    paramasonicEntity: withAudit(
      new FirestoreParamasonicEntityRepository(db),
      'paramasonicEntities',
      auditDeps,
    ),
    paramasonicEntityMember: withAudit(
      new FirestoreParamasonicEntityMemberRepository(db),
      'paramasonicEntityMembers',
      auditDeps,
    ),
    paramasonicEntityPosition: new FirestoreParamasonicEntityPositionRepository(db),
    legalDocumentVersion: new FirestoreLegalDocumentVersionRepository(db),
    legalDocumentAcceptance: new FirestoreLegalDocumentAcceptanceRepository(db),
  };

  // VL6 Business: escrita sempre auditada (histórico de alterações), com
  // `save` decidindo entre criar e atualizar.
  const auditedBusiness = <T extends BaseEntity>(
    repo: FirestoreBusinessCrudRepository<T>,
    entidade: string,
  ): IBusinessCrudRepository<T> => {
    const audited = withAudit(repo, entidade, auditDeps);
    return {
      findById: (id) => repo.findById(id),
      listByTenant: (tenantId) => repo.listByTenant(tenantId),
      save: async (entity) => {
        const existe = await repo.findById(entity.id);
        await (existe ? audited.update(entity) : audited.create(entity));
      },
    };
  };
  const businessRepositories = {
    pages: auditedBusiness(
      new FirestoreBusinessCrudRepository<BusinessPage>(db, BUSINESS_COLLECTIONS.pages),
      BUSINESS_COLLECTIONS.pages,
    ),
    activities: auditedBusiness(
      new FirestoreBusinessCrudRepository<BusinessActivity>(db, BUSINESS_COLLECTIONS.activities, [
        'aceiteRegrasEm',
      ]),
      BUSINESS_COLLECTIONS.activities,
    ),
    jobs: auditedBusiness(
      new FirestoreBusinessCrudRepository<BusinessJob>(db, BUSINESS_COLLECTIONS.jobs, [
        'prazo',
        'encerradaEm',
      ]),
      BUSINESS_COLLECTIONS.jobs,
    ),
    applications: new FirestoreBusinessCrudRepository<BusinessApplication>(
      db,
      BUSINESS_COLLECTIONS.applications,
    ),
    resumes: auditedBusiness(
      new FirestoreBusinessCrudRepository<BusinessResume>(db, BUSINESS_COLLECTIONS.resumes, [
        'autorizacaoConfirmadaEm',
        'venceEm',
      ]),
      BUSINESS_COLLECTIONS.resumes,
    ),
    reports: new FirestoreBusinessCrudRepository<BusinessReport>(db, BUSINESS_COLLECTIONS.reports, [
      'resolvidaEm',
    ]),
    categories: new FirestoreBusinessCrudRepository<BusinessCategory>(
      db,
      BUSINESS_COLLECTIONS.categories,
    ),
    stats: new FirestoreBusinessStatsRepository(db),
  };

  const notificationGateway = new NoopNotificationGateway();
  const dnsResolver = new NodeDnsResolver();
  const apiKeyGenerator = new NodeApiKeyGenerator();

  // Compartilhadas entre uma entrada própria de `useCases` e
  // `ApplyActiveMembersReconciliationUseCase` (que orquestra as duas) —
  // instanciadas uma vez fora do literal porque um objeto não pode se
  // referenciar em construção.
  const setUserStatusUseCase = new SetUserStatusUseCase({
    userRepository: repositories.user,
    clock,
  });
  const registerMemberSituationUseCase = new RegisterMemberSituationUseCase({
    memberRepository: repositories.member,
    situationRecordRepository: repositories.memberSituationRecord,
    positionHistoryRepository: repositories.memberPositionHistory,
    memberTitleRepository: repositories.memberTitle,
    clock,
    idGenerator,
  });

  const biographyFamilyDeps = {
    submissionRepository: repositories.biographyFamilySubmission,
    publicBiographyRepository: repositories.publicBiography,
    memberRepository: repositories.member,
    clock,
    idGenerator,
    hasher,
  };
  const memberPublicationDeps = {
    memberPublicationRepository: repositories.memberPublication,
    memberRepository: repositories.member,
    boardTermRepository: repositories.boardTerm,
    boardPositionAssignmentRepository: repositories.boardPositionAssignment,
    clock,
    idGenerator,
  };
  const useCases = {
    saveMemberPublication: new SaveMemberPublicationUseCase(memberPublicationDeps),
    decidePublicationSite: new DecidePublicationSiteUseCase(memberPublicationDeps),
    setPublicationSituation: new SetPublicationSituationUseCase(memberPublicationDeps),
    listMemberPublications: new ListMemberPublicationsUseCase(memberPublicationDeps),
    listPublicSitePublications: new ListPublicSitePublicationsUseCase(memberPublicationDeps),
    business: new BusinessService({ ...businessRepositories, clock, ids: idGenerator }),
    createTenant: new CreateTenantUseCase({
      tenantRepository: repositories.tenant,
      brandingRepository: repositories.tenantBranding,
      settingsRepository: repositories.tenantSettings,
      roleRepository: repositories.role,
      clock,
      idGenerator,
    }),
    updateTenantBranding: new UpdateTenantBrandingUseCase({
      brandingRepository: repositories.tenantBranding,
      clock,
    }),
    updateHeroPhoto: new UpdateHeroPhotoUseCase({
      tenantRepository: repositories.tenant,
      clock,
    }),
    updateTenantSettings: new UpdateTenantSettingsUseCase({
      settingsRepository: repositories.tenantSettings,
      clock,
    }),
    resolveTenantByHost: new ResolveTenantByHostUseCase({ tenantRepository: repositories.tenant }),
    requestDomainVerification: new RequestDomainVerificationUseCase({
      domainVerificationRepository: repositories.tenantDomainVerification,
      clock,
      idGenerator,
    }),
    verifyDomain: new VerifyDomainUseCase({
      domainVerificationRepository: repositories.tenantDomainVerification,
      tenantRepository: repositories.tenant,
      dnsResolver,
      clock,
    }),
    listAllTenants: new ListAllTenantsUseCase({ tenantRepository: repositories.tenant }),
    setTenantActive: new SetTenantActiveUseCase({ tenantRepository: repositories.tenant, clock }),
    authenticateUser: new AuthenticateUserUseCase({ userRepository: repositories.user, clock }),
    assignRole: new AssignRoleUseCase({
      userRepository: repositories.user,
      roleRepository: repositories.role,
      clock,
    }),
    syncSystemRolePermissions: new SyncSystemRolePermissionsUseCase({
      roleRepository: repositories.role,
      clock,
    }),
    setUserStatus: setUserStatusUseCase,
    bootstrapTenantAdmin: new BootstrapTenantAdminUseCase({
      userRepository: repositories.user,
      roleRepository: repositories.role,
      clock,
    }),
    bootstrapPlatformAdmin: new BootstrapPlatformAdminUseCase({
      userRepository: repositories.user,
      roleRepository: repositories.role,
      clock,
      idGenerator,
    }),
    inviteUser: new InviteUserUseCase({
      userRepository: repositories.user,
      roleRepository: repositories.role,
      clock,
    }),
    listUsers: new ListUsersUseCase({ userRepository: repositories.user }),
    listRoles: new ListRolesUseCase({ roleRepository: repositories.role }),
    createApiKey: new CreateApiKeyUseCase({
      apiKeyRepository: repositories.apiKey,
      apiKeyGenerator,
      clock,
      idGenerator,
    }),
    listApiKeys: new ListApiKeysUseCase({ apiKeyRepository: repositories.apiKey }),
    revokeApiKey: new RevokeApiKeyUseCase({ apiKeyRepository: repositories.apiKey, clock }),
    authenticateApiKey: new AuthenticateApiKeyUseCase({
      apiKeyRepository: repositories.apiKey,
      apiKeyGenerator,
      clock,
    }),

    registerMember: new RegisterMemberUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      clock,
      idGenerator,
    }),
    updateMember: new UpdateMemberUseCase({ memberRepository: repositories.member, clock }),
    updateMemberMemorialMessage: new UpdateMemberMemorialMessageUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    savePublicBiography: new SavePublicBiographyUseCase({
      publicBiographyRepository: repositories.publicBiography,
      memberRepository: repositories.member,
      memberTitleRepository: repositories.memberTitle,
      clock,
    }),
    createBiographyFamilyLink: new CreateBiographyFamilyLinkUseCase(biographyFamilyDeps),
    getBiographyFamilyForm: new GetBiographyFamilyFormUseCase(biographyFamilyDeps),
    submitBiographyFamilyForm: new SubmitBiographyFamilyFormUseCase(biographyFamilyDeps),
    reviewBiographyFamilySubmission: new ReviewBiographyFamilySubmissionUseCase(
      biographyFamilyDeps,
    ),
    listHistoricalVenerableMembers: new ListHistoricalVenerableMembersUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      clock,
      idGenerator,
    }),
    updateMyPhoto: new UpdateMyPhotoUseCase({ memberRepository: repositories.member, clock }),
    updateMyProfile: new UpdateMyProfileUseCase({ memberRepository: repositories.member, clock }),
    claimMemberAccount: new ClaimMemberAccountUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    registerMemberSituation: registerMemberSituationUseCase,
    previewActiveMembersReconciliation: new PreviewActiveMembersReconciliationUseCase({
      memberRepository: repositories.member,
      userRepository: repositories.user,
    }),
    applyActiveMembersReconciliation: new ApplyActiveMembersReconciliationUseCase({
      memberRepository: repositories.member,
      userRepository: repositories.user,
      registerMemberSituation: registerMemberSituationUseCase,
      setUserStatus: setUserStatusUseCase,
      clock,
    }),
    editMemberSituationRecord: new EditMemberSituationRecordUseCase({
      situationRecordRepository: repositories.memberSituationRecord,
      memberRepository: repositories.member,
      clock,
    }),
    seedMemberSituationHistory: new SeedMemberSituationHistoryUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      clock,
      idGenerator,
    }),
    backfillDataFalecimento: new BackfillDataFalecimentoUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      clock,
    }),
    backfillArchiveBoardTermLinks: new BackfillArchiveBoardTermLinksUseCase({
      eventRepository: repositories.event,
      archiveItemRepository: repositories.archiveItem,
      boardTermRepository: repositories.boardTerm,
      clock,
    }),
    backfillConjugeEstadoCivil: new BackfillConjugeEstadoCivilUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    dedupeMemberChildren: new DedupeMemberChildrenUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    // Fase 1 da Fundação do Acervo VL6 (docs/architecture/11-acervo-vl6.md
    // §11.5) — backfill retroativo, disparado manualmente pelo Admin em
    // /admin/acervo/iniciacao-migracao. Mesma técnica de
    // `publishScheduledArchiveItems` abaixo: instancia seu próprio
    // `CreateInitiationArchiveItemUseCase` (não pode referenciar
    // `useCases.createInitiationArchiveItem`, definido mais abaixo neste
    // mesmo literal).
    seedInitiationArchiveItems: new SeedInitiationArchiveItemsUseCase({
      memberRepository: repositories.member,
      createInitiationArchiveItem: new CreateInitiationArchiveItemUseCase({
        archiveItemRepository: repositories.archiveItem,
        eventRepository: repositories.event,
        boardTermRepository: repositories.boardTerm,
        tenantRepository: repositories.tenant,
        clock,
        idGenerator,
      }),
    }),
    // Mesma técnica acima, agora para elevação (2º grau) e exaltação (3º
    // grau) — backfills disparados manualmente em
    // /admin/acervo/elevacao-migracao e /admin/acervo/exaltacao-migracao.
    seedElevationArchiveItems: new SeedElevationArchiveItemsUseCase({
      memberRepository: repositories.member,
      createElevationArchiveItem: new CreateElevationArchiveItemUseCase({
        archiveItemRepository: repositories.archiveItem,
        eventRepository: repositories.event,
        boardTermRepository: repositories.boardTerm,
        tenantRepository: repositories.tenant,
        clock,
        idGenerator,
      }),
    }),
    seedExaltationArchiveItems: new SeedExaltationArchiveItemsUseCase({
      memberRepository: repositories.member,
      createExaltationArchiveItem: new CreateExaltationArchiveItemUseCase({
        archiveItemRepository: repositories.archiveItem,
        eventRepository: repositories.event,
        boardTermRepository: repositories.boardTerm,
        tenantRepository: repositories.tenant,
        clock,
        idGenerator,
      }),
    }),
    searchMembers: new SearchMembersUseCase({
      memberRepository: repositories.member,
      boardTermRepository: repositories.boardTerm,
      boardPositionAssignmentRepository: repositories.boardPositionAssignment,
    }),
    listUpcomingAnniversaries: new ListUpcomingAnniversariesUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    importBirthdayData: new ImportBirthdayDataUseCase({
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    verifyBirthdayData: new VerifyBirthdayDataUseCase({
      memberRepository: repositories.member,
      clock,
    }),
    importConsolidatedReport: new ImportConsolidatedReportUseCase({
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    softDeleteMember: new SoftDeleteMemberUseCase({ memberRepository: repositories.member, clock }),

    createBoardTerm: new CreateBoardTermUseCase({
      boardTermRepository: repositories.boardTerm,
      eventRepository: repositories.event,
      archiveItemRepository: repositories.archiveItem,
      clock,
      idGenerator,
    }),
    updateBoardTerm: new UpdateBoardTermUseCase({
      boardTermRepository: repositories.boardTerm,
      eventRepository: repositories.event,
      archiveItemRepository: repositories.archiveItem,
      clock,
    }),
    normalizeBoardTermNames: new NormalizeBoardTermNamesUseCase({
      boardTermRepository: repositories.boardTerm,
      clock,
    }),
    assignBoardPosition: new AssignBoardPositionUseCase({
      boardTermRepository: repositories.boardTerm,
      assignmentRepository: repositories.boardPositionAssignment,
      memberRepository: repositories.member,
      positionHistoryRepository: repositories.memberPositionHistory,
      memberTitleRepository: repositories.memberTitle,
      clock,
      idGenerator,
    }),
    removeBoardPosition: new RemoveBoardPositionUseCase({
      assignmentRepository: repositories.boardPositionAssignment,
      memberRepository: repositories.member,
      positionHistoryRepository: repositories.memberPositionHistory,
      memberTitleRepository: repositories.memberTitle,
      clock,
      idGenerator,
    }),
    renameBoardPositionCargo: new RenameBoardPositionCargoUseCase({
      assignmentRepository: repositories.boardPositionAssignment,
      positionHistoryRepository: repositories.memberPositionHistory,
      clock,
    }),
    importHistoricalBoardTerms: new ImportHistoricalBoardTermsUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      positionHistoryRepository: repositories.memberPositionHistory,
      memberTitleRepository: repositories.memberTitle,
      boardTermRepository: repositories.boardTerm,
      assignmentRepository: repositories.boardPositionAssignment,
      clock,
      idGenerator,
    }),
    dedupeMemberPositionHistory: new DedupeMemberPositionHistoryUseCase({
      positionHistoryRepository: repositories.memberPositionHistory,
      boardTermRepository: repositories.boardTerm,
      clock,
    }),
    backfillMestreInstaladoTitles: new BackfillMestreInstaladoTitlesUseCase({
      positionHistoryRepository: repositories.memberPositionHistory,
      memberRepository: repositories.member,
      memberTitleRepository: repositories.memberTitle,
      clock,
      idGenerator,
    }),
    auditBoardTermCoverage: new AuditBoardTermCoverageUseCase({
      boardTermRepository: repositories.boardTerm,
      positionHistoryRepository: repositories.memberPositionHistory,
      memberRepository: repositories.member,
    }),
    listDuplicateMembers: new ListDuplicateMembersUseCase({
      memberRepository: repositories.member,
    }),
    mergeDuplicateMembers: new MergeDuplicateMembersUseCase({
      memberRepository: repositories.member,
      situationRecordRepository: repositories.memberSituationRecord,
      positionHistoryRepository: repositories.memberPositionHistory,
      assignmentRepository: repositories.boardPositionAssignment,
      clock,
    }),
    getActiveBoard: new GetActiveBoardUseCase({
      boardTermRepository: repositories.boardTerm,
      assignmentRepository: repositories.boardPositionAssignment,
      memberRepository: repositories.member,
    }),
    getPublicBoard: new GetPublicBoardUseCase({
      boardTermRepository: repositories.boardTerm,
      assignmentRepository: repositories.boardPositionAssignment,
      memberRepository: repositories.member,
    }),
    listBoardTerms: new ListBoardTermsUseCase({ boardTermRepository: repositories.boardTerm }),
    createCommittee: new CreateCommitteeUseCase({
      committeeRepository: repositories.committee,
      boardTermRepository: repositories.boardTerm,
      clock,
      idGenerator,
    }),
    listCommitteesByGestao: new ListCommitteesByGestaoUseCase({
      committeeRepository: repositories.committee,
    }),
    listMyCommittees: new ListMyCommitteesUseCase({
      committeeRepository: repositories.committee,
      memberRepository: repositories.member,
    }),
    updateCommittee: new UpdateCommitteeUseCase({
      committeeRepository: repositories.committee,
      memberRepository: repositories.member,
      clock,
    }),

    unificarTrabalhoDoIrmao: new UnificarTrabalhoDoIrmaoUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    unificarGrauFilosofico: new UnificarGrauFilosoficoUseCase({
      philosophicalJourneyRepository: repositories.philosophicalJourney,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    definirGrauInformado: new DefinirGrauInformadoUseCase({
      philosophicalJourneyRepository: repositories.philosophicalJourney,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    unificarContatosDoIrmao: new UnificarContatosDoIrmaoUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    updateCentralProfile: new UpdateCentralProfileUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    updatePublicationSettings: new UpdatePublicationSettingsUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      publicationConsentRepository: repositories.publicationConsent,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    withdrawFromDirectory: new WithdrawFromDirectoryUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      publicationConsentRepository: repositories.publicationConsent,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    updateMemberCentralProfileAssisted: new UpdateMemberCentralProfileAssistedUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      memberRepository: repositories.member,
      auditLogRepository,
      clock,
      idGenerator,
    }),
    recordMemberProfileConsent: new RecordMemberProfileConsentUseCase({
      publicationConsentRepository: repositories.publicationConsent,
      memberRepository: repositories.member,
      auditLogRepository,
      clock,
      idGenerator,
    }),
    revokeMemberProfileConsent: new RevokeMemberProfileConsentUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      publicationConsentRepository: repositories.publicationConsent,
      memberRepository: repositories.member,
      auditLogRepository,
      clock,
      idGenerator,
    }),
    publishMemberProfileBlocks: new PublishMemberProfileBlocksUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      publicationConsentRepository: repositories.publicationConsent,
      memberRepository: repositories.member,
      auditLogRepository,
      clock,
      idGenerator,
    }),
    getPublicMemberProfile: new GetPublicMemberProfileUseCase({
      memberRepository: repositories.member,
      tenantRepository: repositories.tenant,
      memberCentralProfileRepository: repositories.memberCentralProfile,
      publicationSettingsRepository: repositories.publicationSettings,
      memberPositionHistoryRepository: repositories.memberPositionHistory,
      memberSituationRecordRepository: repositories.memberSituationRecord,
      boardTermRepository: repositories.boardTerm,
      committeeRepository: repositories.committee,
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
      personFraternalRecordRepository: repositories.personFraternalRecord,
      philosophicalJourneyRepository: repositories.philosophicalJourney,
    }),
    searchDirectory: new SearchDirectoryUseCase({
      memberRepository: repositories.member,
      memberCentralProfileRepository: repositories.memberCentralProfile,
      publicationSettingsRepository: repositories.publicationSettings,
      boardTermRepository: repositories.boardTerm,
      boardPositionAssignmentRepository: repositories.boardPositionAssignment,
      committeeRepository: repositories.committee,
    }),
    suspendCentralProfile: new SuspendCentralProfileUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    reactivateCentralProfile: new ReactivateCentralProfileUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      clock,
    }),
    listCentralProfilesAdminView: new ListCentralProfilesAdminViewUseCase({
      publicationSettingsRepository: repositories.publicationSettings,
      memberRepository: repositories.member,
    }),
    listBusinessSubmissions: new ListBusinessSubmissionsUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      memberRepository: repositories.member,
    }),
    reviewBusinessSubmission: new ReviewBusinessSubmissionUseCase({
      memberCentralProfileRepository: repositories.memberCentralProfile,
      clock,
    }),
    migrateMemberEmpresaToNegocios: new MigrateMemberEmpresaToNegociosUseCase({
      memberRepository: repositories.member,
      memberCentralProfileRepository: repositories.memberCentralProfile,
      clock,
      idGenerator,
    }),
    findColleaguesByCnpj: new FindColleaguesByCnpjUseCase({
      memberRepository: repositories.member,
      memberCentralProfileRepository: repositories.memberCentralProfile,
    }),

    createNews: new CreateNewsUseCase({ newsRepository: repositories.news, clock, idGenerator }),
    updateNews: new UpdateNewsUseCase({ newsRepository: repositories.news, clock }),
    publishNews: new PublishNewsUseCase({ newsRepository: repositories.news, clock }),
    publishPalavraDoVeneravel: new PublishPalavraDoVeneravelUseCase({
      newsRepository: repositories.news,
      boardTermRepository: repositories.boardTerm,
      boardPositionAssignmentRepository: repositories.boardPositionAssignment,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    listPublishedNews: new ListPublishedNewsUseCase({ newsRepository: repositories.news }),
    listAllNews: new ListAllNewsUseCase({ newsRepository: repositories.news }),
    deleteNews: new DeleteNewsUseCase({ newsRepository: repositories.news, clock }),
    hardDeleteNews: new HardDeleteNewsUseCase({ newsRepository: repositories.news }),
    listConcludedNews: new ListConcludedNewsUseCase({ newsRepository: repositories.news }),
    createAnnouncement: new CreateAnnouncementUseCase({
      announcementRepository: repositories.announcement,
      clock,
      idGenerator,
    }),
    publishAnnouncement: new PublishAnnouncementUseCase({
      announcementRepository: repositories.announcement,
      clock,
    }),
    listActiveAnnouncements: new ListActiveAnnouncementsUseCase({
      announcementRepository: repositories.announcement,
    }),
    listAllAnnouncements: new ListAllAnnouncementsUseCase({
      announcementRepository: repositories.announcement,
    }),
    listAllActiveAnnouncements: new ListAllActiveAnnouncementsUseCase({
      announcementRepository: repositories.announcement,
      clock,
    }),
    updateAnnouncement: new UpdateAnnouncementUseCase({
      announcementRepository: repositories.announcement,
      clock,
    }),
    deleteAnnouncement: new DeleteAnnouncementUseCase({
      announcementRepository: repositories.announcement,
      clock,
    }),
    hardDeleteAnnouncement: new HardDeleteAnnouncementUseCase({
      announcementRepository: repositories.announcement,
    }),
    listConcludedAnnouncements: new ListConcludedAnnouncementsUseCase({
      announcementRepository: repositories.announcement,
      clock,
    }),
    createInspirationalQuote: new CreateInspirationalQuoteUseCase({
      quoteRepository: repositories.inspirationalQuote,
      clock,
      idGenerator,
    }),
    updateInspirationalQuote: new UpdateInspirationalQuoteUseCase({
      quoteRepository: repositories.inspirationalQuote,
      clock,
    }),
    toggleInspirationalQuoteActive: new ToggleInspirationalQuoteActiveUseCase({
      quoteRepository: repositories.inspirationalQuote,
      clock,
    }),
    listAllInspirationalQuotes: new ListAllInspirationalQuotesUseCase({
      quoteRepository: repositories.inspirationalQuote,
    }),
    listActiveInspirationalQuotes: new ListActiveInspirationalQuotesUseCase({
      quoteRepository: repositories.inspirationalQuote,
    }),
    deleteInspirationalQuote: new DeleteInspirationalQuoteUseCase({
      quoteRepository: repositories.inspirationalQuote,
      clock,
    }),
    hardDeleteInspirationalQuote: new HardDeleteInspirationalQuoteUseCase({
      quoteRepository: repositories.inspirationalQuote,
    }),
    listConcludedInspirationalQuotes: new ListConcludedInspirationalQuotesUseCase({
      quoteRepository: repositories.inspirationalQuote,
    }),
    createNewsComment: new CreateNewsCommentUseCase({
      newsCommentRepository: repositories.newsComment,
      newsRepository: repositories.news,
      memberRepository: repositories.member,
      roleRepository: repositories.role,
      userRepository: repositories.user,
      notificationRepository: repositories.notification,
      notificationPreferenceRepository: repositories.notificationPreference,
      notificationGateway,
      clock,
      idGenerator,
    }),
    moderateNewsComment: new ModerateNewsCommentUseCase({
      newsCommentRepository: repositories.newsComment,
      clock,
    }),
    listApprovedNewsComments: new ListApprovedNewsCommentsUseCase({
      newsCommentRepository: repositories.newsComment,
    }),
    listPendingNewsComments: new ListPendingNewsCommentsUseCase({
      newsCommentRepository: repositories.newsComment,
    }),

    recordAuditEntry: new RecordAuditEntryUseCase({
      auditLogRepository: repositories.auditLog,
      clock,
      idGenerator,
    }),
    listAuditLog: new ListAuditLogUseCase({ auditLogRepository: repositories.auditLog }),

    deleteMyAccount: new DeleteMyAccountUseCase({
      userRepository: repositories.user,
      roleRepository: repositories.role,
      memberRepository: repositories.member,
      personalEventRepository: repositories.personalEvent,
      personalTaskRepository: repositories.personalTask,
      personalNoteRepository: repositories.personalNote,
      libraryFavoriteRepository: repositories.libraryFavorite,
      googleCalendarConnectionRepository: repositories.googleCalendarConnection,
      notificationRepository: repositories.notification,
      auditLogRepository: repositories.auditLog,
      clock,
      idGenerator,
    }),

    createFileCategory: new CreateFileCategoryUseCase({
      fileCategoryRepository: repositories.fileCategory,
      clock,
      idGenerator,
    }),
    listFileCategories: new ListFileCategoriesUseCase({
      fileCategoryRepository: repositories.fileCategory,
    }),
    registerMemberTitle: new RegisterMemberTitleUseCase({
      memberTitleRepository: repositories.memberTitle,
      clock,
      idGenerator,
    }),
    listMemberTitles: new ListMemberTitlesUseCase({
      memberTitleRepository: repositories.memberTitle,
    }),
    removeMemberTitle: new RemoveMemberTitleUseCase({
      memberTitleRepository: repositories.memberTitle,
      clock,
    }),
    registerHonor: new RegisterHonorUseCase({
      honorRepository: repositories.honor,
      clock,
      idGenerator,
    }),
    listHonors: new ListHonorsUseCase({
      honorRepository: repositories.honor,
    }),
    listHonorGallery: new ListHonorGalleryUseCase({
      honorRepository: repositories.honor,
    }),
    removeHonor: new RemoveHonorUseCase({
      honorRepository: repositories.honor,
      clock,
    }),
    createParamasonicEntity: new CreateParamasonicEntityUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
      idGenerator,
    }),
    updateParamasonicEntity: new UpdateParamasonicEntityUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
    }),
    updateParamasonicEntitySitePage: new UpdateParamasonicEntitySitePageUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
    }),
    listParamasonicEntities: new ListParamasonicEntitiesUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
    }),
    getParamasonicEntity: new GetParamasonicEntityUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
    }),
    softDeleteParamasonicEntity: new SoftDeleteParamasonicEntityUseCase({
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
    }),
    addParamasonicEntityMember: new AddParamasonicEntityMemberUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    listParamasonicEntityMembers: new ListParamasonicEntityMembersUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      memberRepository: repositories.member,
    }),
    listAllParamasonicEntityMembers: new ListAllParamasonicEntityMembersUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      memberRepository: repositories.member,
    }),
    removeParamasonicEntityMember: new RemoveParamasonicEntityMemberUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      clock,
    }),
    updateParamasonicEntityMember: new UpdateParamasonicEntityMemberUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      personFraternalRecordRepository: repositories.personFraternalRecord,
      memberTitleRepository: repositories.memberTitle,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    createParamasonicEntityPosition: new CreateParamasonicEntityPositionUseCase({
      paramasonicEntityPositionRepository: repositories.paramasonicEntityPosition,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
      idGenerator,
    }),
    listParamasonicEntityPositions: new ListParamasonicEntityPositionsUseCase({
      paramasonicEntityPositionRepository: repositories.paramasonicEntityPosition,
    }),
    removeParamasonicEntityPosition: new RemoveParamasonicEntityPositionUseCase({
      paramasonicEntityPositionRepository: repositories.paramasonicEntityPosition,
      clock,
    }),
    importDemolayChapterRoster: new ImportDemolayChapterRosterUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      clock,
      idGenerator,
    }),
    crossReferenceDemolayRoster: new CrossReferenceDemolayRosterUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      personFraternalRecordRepository: repositories.personFraternalRecord,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    registerPhilosophicalJourney: new RegisterPhilosophicalJourneyUseCase({
      philosophicalJourneyRepository: repositories.philosophicalJourney,
      clock,
      idGenerator,
    }),
    listPhilosophicalJourneys: new ListPhilosophicalJourneysUseCase({
      philosophicalJourneyRepository: repositories.philosophicalJourney,
    }),
    removePhilosophicalJourney: new RemovePhilosophicalJourneyUseCase({
      philosophicalJourneyRepository: repositories.philosophicalJourney,
      clock,
    }),
    createFileAsset: new CreateFileAssetUseCase({
      fileAssetRepository: repositories.fileAsset,
      clock,
      idGenerator,
    }),
    updateFileAsset: new UpdateFileAssetUseCase({
      fileAssetRepository: repositories.fileAsset,
      clock,
    }),
    publishFileAsset: new PublishFileAssetUseCase({
      fileAssetRepository: repositories.fileAsset,
      clock,
    }),
    listAllFileAssets: new ListAllFileAssetsUseCase({
      fileAssetRepository: repositories.fileAsset,
    }),
    listPublishedFilesByCategory: new ListPublishedFilesByCategoryUseCase({
      fileAssetRepository: repositories.fileAsset,
    }),
    recordFileView: new RecordFileViewUseCase({ fileAssetRepository: repositories.fileAsset }),
    recordFileDownload: new RecordFileDownloadUseCase({
      fileAssetRepository: repositories.fileAsset,
    }),
    softDeleteFileAsset: new SoftDeleteFileAssetUseCase({
      fileAssetRepository: repositories.fileAsset,
      clock,
    }),

    listEventLocations: new ListEventLocationsUseCase({
      eventLocationRepository: repositories.eventLocation,
      eventRepository: repositories.event,
      clock,
    }),
    createEventLocation: new CreateEventLocationUseCase({
      eventLocationRepository: repositories.eventLocation,
      clock,
      idGenerator,
    }),
    updateEventLocation: new UpdateEventLocationUseCase({
      eventLocationRepository: repositories.eventLocation,
      eventRepository: repositories.event,
      clock,
    }),
    archiveEventLocation: new ArchiveEventLocationUseCase({
      eventLocationRepository: repositories.eventLocation,
      clock,
    }),

    createLibraryCategory: new CreateLibraryCategoryUseCase({
      libraryCategoryRepository: repositories.libraryCategory,
      clock,
      idGenerator,
    }),
    listLibraryCategories: new ListLibraryCategoriesUseCase({
      libraryCategoryRepository: repositories.libraryCategory,
    }),
    addLibraryItem: new AddLibraryItemUseCase({
      libraryItemRepository: repositories.libraryItem,
      fileAssetRepository: repositories.fileAsset,
      clock,
      idGenerator,
    }),
    listLibraryItemsByCategory: new ListLibraryItemsByCategoryUseCase({
      libraryItemRepository: repositories.libraryItem,
    }),
    listAllLibraryItems: new ListAllLibraryItemsUseCase({
      libraryItemRepository: repositories.libraryItem,
    }),
    toggleLibraryFavorite: new ToggleLibraryFavoriteUseCase({
      favoriteRepository: repositories.libraryFavorite,
      clock,
      idGenerator,
    }),
    listMyFavorites: new ListMyFavoritesUseCase({
      favoriteRepository: repositories.libraryFavorite,
    }),
    recordLibraryView: new RecordLibraryViewUseCase({
      libraryItemRepository: repositories.libraryItem,
      fileAssetRepository: repositories.fileAsset,
    }),
    recordLibraryDownload: new RecordLibraryDownloadUseCase({
      libraryItemRepository: repositories.libraryItem,
      fileAssetRepository: repositories.fileAsset,
    }),

    createEvent: new CreateEventUseCase({
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      clock,
      idGenerator,
    }),
    seedSessionClassification: new SeedSessionClassificationUseCase({
      eventRepository: repositories.event,
      clock,
    }),
    listSessionsPendingReview: new ListSessionsPendingReviewUseCase({
      eventRepository: repositories.event,
    }),
    reclassifySession: new ReclassifySessionUseCase({
      eventRepository: repositories.event,
      clock,
    }),
    updateEvent: new UpdateEventUseCase({
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      clock,
    }),
    deleteEvent: new DeleteEventUseCase({
      eventRepository: repositories.event,
      clock,
    }),
    hardDeleteEvent: new HardDeleteEventUseCase({
      eventRepository: repositories.event,
    }),
    listConcludedEvents: new ListConcludedEventsUseCase({
      eventRepository: repositories.event,
      clock,
    }),
    listUpcomingEvents: new ListUpcomingEventsUseCase({
      eventRepository: repositories.event,
      clock,
    }),
    listAllEvents: new ListAllEventsUseCase({ eventRepository: repositories.event }),
    confirmAttendance: new ConfirmAttendanceUseCase({
      eventRepository: repositories.event,
      attendanceRepository: repositories.eventAttendance,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    listEventAttendees: new ListEventAttendeesUseCase({
      attendanceRepository: repositories.eventAttendance,
    }),
    listEventsInRange: new ListEventsInRangeUseCase({ eventRepository: repositories.event }),

    createPersonalEvent: new CreatePersonalEventUseCase({
      personalEventRepository: repositories.personalEvent,
      clock,
      idGenerator,
    }),
    updatePersonalEvent: new UpdatePersonalEventUseCase({
      personalEventRepository: repositories.personalEvent,
      clock,
    }),
    deletePersonalEvent: new DeletePersonalEventUseCase({
      personalEventRepository: repositories.personalEvent,
      clock,
    }),
    listMyPersonalEvents: new ListMyPersonalEventsUseCase({
      personalEventRepository: repositories.personalEvent,
    }),

    createPersonalTask: new CreatePersonalTaskUseCase({
      personalTaskRepository: repositories.personalTask,
      clock,
      idGenerator,
    }),
    togglePersonalTask: new TogglePersonalTaskUseCase({
      personalTaskRepository: repositories.personalTask,
      clock,
    }),
    deletePersonalTask: new DeletePersonalTaskUseCase({
      personalTaskRepository: repositories.personalTask,
      clock,
    }),
    listMyPersonalTasks: new ListMyPersonalTasksUseCase({
      personalTaskRepository: repositories.personalTask,
    }),

    createPersonalNote: new CreatePersonalNoteUseCase({
      personalNoteRepository: repositories.personalNote,
      clock,
      idGenerator,
    }),
    updatePersonalNote: new UpdatePersonalNoteUseCase({
      personalNoteRepository: repositories.personalNote,
      clock,
    }),
    deletePersonalNote: new DeletePersonalNoteUseCase({
      personalNoteRepository: repositories.personalNote,
      clock,
    }),
    listMyPersonalNotes: new ListMyPersonalNotesUseCase({
      personalNoteRepository: repositories.personalNote,
    }),
    upsertPersonalEventNote: new UpsertPersonalEventNoteUseCase({
      personalNoteRepository: repositories.personalNote,
      clock,
      idGenerator,
    }),

    startGoogleConnection: new StartGoogleConnectionUseCase({
      googleCalendarService,
      stateSigner: oAuthStateSigner,
      clock,
    }),
    completeGoogleConnection: new CompleteGoogleConnectionUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      googleCalendarService,
      tokenCipher,
      stateSigner: oAuthStateSigner,
      clock,
      idGenerator,
    }),
    disconnectGoogleCalendar: new DisconnectGoogleCalendarUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      googleCalendarService,
      tokenCipher,
    }),
    loadGoogleEvents: new LoadGoogleEventsUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      eventCacheRepository: repositories.googleCalendarEventCache,
      googleCalendarService,
      tokenCipher,
      clock,
      idGenerator,
    }),
    syncVl6EventToGoogle: new SyncVl6EventToGoogleUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      syncLinkRepository: repositories.googleEventSyncLink,
      googleCalendarService,
      tokenCipher,
      clock,
      idGenerator,
    }),
    syncVl6EventToAllConnectedUsers: new SyncVl6EventToAllConnectedUsersUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      syncLinkRepository: repositories.googleEventSyncLink,
      googleCalendarService,
      tokenCipher,
      clock,
      idGenerator,
    }),
    syncPersonalEventToGoogle: new SyncPersonalEventToGoogleUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      syncLinkRepository: repositories.googleEventSyncLink,
      personalEventRepository: repositories.personalEvent,
      googleCalendarService,
      tokenCipher,
      clock,
      idGenerator,
    }),
    updateGoogleEvent: new UpdateGoogleEventUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      syncLinkRepository: repositories.googleEventSyncLink,
      googleCalendarService,
      tokenCipher,
    }),
    deleteOrCancelGoogleEvent: new DeleteOrCancelGoogleEventUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      syncLinkRepository: repositories.googleEventSyncLink,
      googleCalendarService,
      tokenCipher,
    }),
    updateGoogleCalendarPreferences: new UpdateGoogleCalendarPreferencesUseCase({
      connectionRepository: repositories.googleCalendarConnection,
      clock,
    }),

    notifyRecipient: new NotifyRecipientUseCase({
      notificationRepository: repositories.notification,
      notificationPreferenceRepository: repositories.notificationPreference,
      notificationGateway,
      clock,
      idGenerator,
    }),
    listMyNotifications: new ListMyNotificationsUseCase({
      notificationRepository: repositories.notification,
    }),
    markNotificationAsRead: new MarkNotificationAsReadUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    markNotificationAsUnread: new MarkNotificationAsUnreadUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    toggleNotificationImportant: new ToggleNotificationImportantUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    toggleNotificationArchived: new ToggleNotificationArchivedUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    acknowledgeNotification: new AcknowledgeNotificationUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    archiveExpiredNotifications: new ArchiveExpiredNotificationsUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    purgeExpiredNotifications: new PurgeExpiredNotificationsUseCase({
      notificationRepository: repositories.notification,
      clock,
    }),
    deleteReadNotification: new DeleteReadNotificationUseCase({
      notificationRepository: repositories.notification,
    }),
    deleteAllReadNotifications: new DeleteAllReadNotificationsUseCase({
      notificationRepository: repositories.notification,
    }),
    sendTargetedNotification: new SendTargetedNotificationUseCase({
      memberRepository: repositories.member,
      notificationRepository: repositories.notification,
      notificationPreferenceRepository: repositories.notificationPreference,
      notificationGateway,
      clock,
      idGenerator,
    }),
    updateNotificationPreference: new UpdateNotificationPreferenceUseCase({
      preferenceRepository: repositories.notificationPreference,
      clock,
      idGenerator,
    }),
    createLink: new CreateLinkUseCase({ linkRepository: repositories.link, clock, idGenerator }),
    updateLink: new UpdateLinkUseCase({ linkRepository: repositories.link, clock }),
    setLinkActive: new SetLinkActiveUseCase({ linkRepository: repositories.link, clock }),
    moveLink: new MoveLinkUseCase({ linkRepository: repositories.link, clock }),
    listActiveLinks: new ListActiveLinksUseCase({ linkRepository: repositories.link }),
    listAllLinks: new ListAllLinksUseCase({ linkRepository: repositories.link }),
    toggleLinkFavorite: new ToggleLinkFavoriteUseCase({
      favoriteRepository: repositories.linkFavorite,
      clock,
      idGenerator,
    }),
    listMyLinkFavorites: new ListMyLinkFavoritesUseCase({
      favoriteRepository: repositories.linkFavorite,
    }),
    submitLinkSuggestion: new SubmitLinkSuggestionUseCase({
      suggestionRepository: repositories.linkSuggestion,
      clock,
      idGenerator,
    }),
    listPendingLinkSuggestions: new ListPendingLinkSuggestionsUseCase({
      suggestionRepository: repositories.linkSuggestion,
    }),
    approveLinkSuggestion: new ApproveLinkSuggestionUseCase({
      suggestionRepository: repositories.linkSuggestion,
      clock,
    }),
    rejectLinkSuggestion: new RejectLinkSuggestionUseCase({
      suggestionRepository: repositories.linkSuggestion,
      clock,
    }),

    createArtTemplate: new CreateArtTemplateUseCase({
      artTemplateRepository: repositories.artTemplate,
      clock,
      idGenerator,
    }),
    updateArtTemplate: new UpdateArtTemplateUseCase({
      artTemplateRepository: repositories.artTemplate,
      clock,
    }),
    deleteArtTemplate: new DeleteArtTemplateUseCase({
      artTemplateRepository: repositories.artTemplate,
      clock,
    }),
    listArtTemplates: new ListArtTemplatesUseCase({
      artTemplateRepository: repositories.artTemplate,
    }),
    createPublicationFromEvent: new CreatePublicationFromEventUseCase({
      publicationRepository: repositories.publication,
      artTemplateRepository: repositories.artTemplate,
      eventRepository: repositories.event,
      clock,
      idGenerator,
    }),
    createPublicationFromBirthday: new CreatePublicationFromBirthdayUseCase({
      publicationRepository: repositories.publication,
      artTemplateRepository: repositories.artTemplate,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    generatePublicationAsset: new GeneratePublicationAssetUseCase({
      publicationRepository: repositories.publication,
      clock,
    }),
    approvePublication: new ApprovePublicationUseCase({
      publicationRepository: repositories.publication,
      clock,
    }),
    markPublicationAsPublished: new MarkPublicationAsPublishedUseCase({
      publicationRepository: repositories.publication,
      clock,
    }),
    archivePublication: new ArchivePublicationUseCase({
      publicationRepository: repositories.publication,
      clock,
    }),
    listPublications: new ListPublicationsUseCase({
      publicationRepository: repositories.publication,
    }),
    updatePublication: new UpdatePublicationUseCase({
      publicationRepository: repositories.publication,
      clock,
    }),

    createGalleryAlbum: new CreateGalleryAlbumUseCase({
      galleryAlbumRepository: repositories.galleryAlbum,
      clock,
      idGenerator,
    }),
    deleteGalleryAlbum: new DeleteGalleryAlbumUseCase({
      galleryAlbumRepository: repositories.galleryAlbum,
      clock,
    }),
    listGalleryAlbums: new ListGalleryAlbumsUseCase({
      galleryAlbumRepository: repositories.galleryAlbum,
    }),
    addGalleryMedia: new AddGalleryMediaUseCase({
      galleryMediaRepository: repositories.galleryMedia,
      galleryAlbumRepository: repositories.galleryAlbum,
      clock,
      idGenerator,
    }),
    listGalleryMediaByAlbum: new ListGalleryMediaByAlbumUseCase({
      galleryMediaRepository: repositories.galleryMedia,
    }),

    createArchiveCollection: new CreateArchiveCollectionUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
      clock,
      idGenerator,
    }),
    updateArchiveCollection: new UpdateArchiveCollectionUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
      clock,
    }),
    publishArchiveCollection: new PublishArchiveCollectionUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
      clock,
    }),
    listArchiveCollections: new ListArchiveCollectionsUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
    }),
    listPublishedArchiveCollections: new ListPublishedArchiveCollectionsUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
    }),
    getArchiveCollectionBySlug: new GetArchiveCollectionBySlugUseCase({
      archiveCollectionRepository: repositories.archiveCollection,
    }),
    createArchiveRelation: new CreateArchiveRelationUseCase({
      archiveRelationRepository: repositories.archiveRelation,
      clock,
      idGenerator,
    }),
    listArchiveRelations: new ListArchiveRelationsUseCase({
      archiveRelationRepository: repositories.archiveRelation,
    }),
    listRelationsForNode: new ListRelationsForNodeUseCase({
      archiveRelationRepository: repositories.archiveRelation,
    }),
    softDeleteArchiveRelation: new SoftDeleteArchiveRelationUseCase({
      archiveRelationRepository: repositories.archiveRelation,
      clock,
    }),
    // Constelação da Memória explorável (pacote de implantação do
    // Administrador) — camada de leitura que nunca depende só de
    // `archiveRelation`.
    getConstellationRoots: new GetConstellationRootsUseCase({
      archiveItemRepository: repositories.archiveItem,
      memberRepository: repositories.member,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      archiveCollectionRepository: repositories.archiveCollection,
    }),
    expandConstellationNode: new ExpandConstellationNodeUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      archiveRelationRepository: repositories.archiveRelation,
      archiveCollectionRepository: repositories.archiveCollection,
      memberRepository: repositories.member,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
    }),
    // "Meu quadro" — recorte pessoal e salvo/versionado da Constelação.
    createConstellationView: new CreateConstellationViewUseCase({
      constellationViewRepository: repositories.constellationView,
      constellationViewRevisionRepository: repositories.constellationViewRevision,
      clock,
      idGenerator,
    }),
    updateConstellationView: new UpdateConstellationViewUseCase({
      constellationViewRepository: repositories.constellationView,
      constellationViewRevisionRepository: repositories.constellationViewRevision,
      clock,
      idGenerator,
    }),
    deleteConstellationView: new DeleteConstellationViewUseCase({
      constellationViewRepository: repositories.constellationView,
      clock,
    }),
    listMyConstellationViews: new ListMyConstellationViewsUseCase({
      constellationViewRepository: repositories.constellationView,
    }),
    getConstellationView: new GetConstellationViewUseCase({
      constellationViewRepository: repositories.constellationView,
    }),
    listConstellationViewRevisions: new ListConstellationViewRevisionsUseCase({
      constellationViewRepository: repositories.constellationView,
      constellationViewRevisionRepository: repositories.constellationViewRevision,
    }),
    restoreConstellationViewRevision: new RestoreConstellationViewRevisionUseCase({
      constellationViewRepository: repositories.constellationView,
      constellationViewRevisionRepository: repositories.constellationViewRevision,
      clock,
      idGenerator,
    }),
    createArchiveExhibition: new CreateArchiveExhibitionUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
      clock,
      idGenerator,
    }),
    updateArchiveExhibition: new UpdateArchiveExhibitionUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
      clock,
    }),
    publishArchiveExhibition: new PublishArchiveExhibitionUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
      clock,
    }),
    listArchiveExhibitions: new ListArchiveExhibitionsUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
    }),
    listPublishedArchiveExhibitions: new ListPublishedArchiveExhibitionsUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
    }),
    getArchiveExhibitionBySlug: new GetArchiveExhibitionBySlugUseCase({
      archiveExhibitionRepository: repositories.archiveExhibition,
    }),
    upsertArchiveCatalogEntry: new UpsertArchiveCatalogEntryUseCase({
      archiveCatalogEntryRepository: repositories.archiveCatalogEntry,
      clock,
      idGenerator,
    }),
    publishArchiveCatalogEntry: new PublishArchiveCatalogEntryUseCase({
      archiveCatalogEntryRepository: repositories.archiveCatalogEntry,
      clock,
    }),
    listArchiveCatalogEntries: new ListArchiveCatalogEntriesUseCase({
      archiveCatalogEntryRepository: repositories.archiveCatalogEntry,
    }),
    getArchiveCatalogEntryByOrigemId: new GetArchiveCatalogEntryByOrigemIdUseCase({
      archiveCatalogEntryRepository: repositories.archiveCatalogEntry,
    }),
    submitArchiveContribution: new SubmitArchiveContributionUseCase({
      archiveContributionRepository: repositories.archiveContribution,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),
    listMyArchiveContributions: new ListMyArchiveContributionsUseCase({
      archiveContributionRepository: repositories.archiveContribution,
      memberRepository: repositories.member,
    }),
    listArchiveContributions: new ListArchiveContributionsUseCase({
      archiveContributionRepository: repositories.archiveContribution,
    }),
    moderateArchiveContribution: new ModerateArchiveContributionUseCase({
      archiveContributionRepository: repositories.archiveContribution,
      clock,
      eventRepository: repositories.event,
      memberRepository: repositories.member,
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      idGenerator,
    }),

    // Fase 1 da Fundação do Acervo VL6 (docs/architecture/11-acervo-vl6.md §11.5)
    findBoardTermForDate: new FindBoardTermForDateUseCase({
      boardTermRepository: repositories.boardTerm,
    }),
    createArchiveItem: new CreateArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      clock,
      idGenerator,
    }),
    createInitiationArchiveItem: new CreateInitiationArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      tenantRepository: repositories.tenant,
      clock,
      idGenerator,
    }),
    createElevationArchiveItem: new CreateElevationArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      tenantRepository: repositories.tenant,
      clock,
      idGenerator,
    }),
    createExaltationArchiveItem: new CreateExaltationArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      tenantRepository: repositories.tenant,
      clock,
      idGenerator,
    }),
    removeMemberFromCeremonyArchiveItem: new RemoveMemberFromCeremonyArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      eventRepository: repositories.event,
      clock,
    }),
    registerMediaAsset: new RegisterMediaAssetUseCase({
      mediaAssetRepository: repositories.mediaAsset,
      clock,
      idGenerator,
    }),
    attachMediaToArchiveItem: new AttachMediaToArchiveItemUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      archiveItemRepository: repositories.archiveItem,
      mediaAssetRepository: repositories.mediaAsset,
      clock,
      idGenerator,
    }),
    setArchiveItemCover: new SetArchiveItemCoverUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    setArchiveItemInstagramLink: new SetArchiveItemInstagramLinkUseCase({
      archiveItemRepository: repositories.archiveItem,
      clock,
    }),
    softDeleteArchiveItem: new SoftDeleteArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      clock,
    }),
    mergeArchiveItems: new MergeArchiveItemsUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    restoreArchiveItem: new RestoreArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
    }),
    updateArchiveMediaBatch: new UpdateArchiveMediaBatchUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),

    // Fase 3 — Organização (docs/architecture/11-acervo-vl6.md §11.6)
    reorderArchiveMedia: new ReorderArchiveMediaUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    softDeleteArchiveMedia: new SoftDeleteArchiveMediaUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    restoreArchiveMedia: new RestoreArchiveMediaUseCase({
      archiveMediaRepository: repositories.archiveMedia,
    }),
    publishArchiveItem: new PublishArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    unpublishArchiveItem: new UnpublishArchiveItemUseCase({
      archiveItemRepository: repositories.archiveItem,
      clock,
    }),

    // Fase 5 — Memória institucional (docs/architecture/11-acervo-vl6.md §11.6e)
    migrateGalleryAlbum: new MigrateGalleryAlbumUseCase({
      galleryAlbumRepository: repositories.galleryAlbum,
      galleryMediaRepository: repositories.galleryMedia,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      clock,
      idGenerator,
    }),

    // Fase B — Publicação avançada (docs/architecture/11-acervo-vl6.md §11.5/§11.6)
    scheduleArchiveItemPublication: new ScheduleArchiveItemPublicationUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    publishScheduledArchiveItems: new PublishScheduledArchiveItemsUseCase({
      archiveItemRepository: repositories.archiveItem,
      publishArchiveItem: new PublishArchiveItemUseCase({
        archiveItemRepository: repositories.archiveItem,
        archiveMediaRepository: repositories.archiveMedia,
        clock,
      }),
      clock,
    }),
    setArchiveMediaPoster: new SetArchiveMediaPosterUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      clock,
    }),
    listDuplicateMediaAssets: new ListDuplicateMediaAssetsUseCase({
      mediaAssetRepository: repositories.mediaAsset,
      archiveMediaRepository: repositories.archiveMedia,
    }),

    // Fase C — Administração & métricas (docs/architecture/11-acervo-vl6.md)
    migrateFileAsset: new MigrateFileAssetUseCase({
      fileAssetRepository: repositories.fileAsset,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      clock,
      idGenerator,
    }),
    migrateLibraryItem: new MigrateLibraryItemUseCase({
      libraryItemRepository: repositories.libraryItem,
      fileAssetRepository: repositories.fileAsset,
      eventRepository: repositories.event,
      boardTermRepository: repositories.boardTerm,
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      clock,
      idGenerator,
    }),
    recordArchiveMediaView: new RecordArchiveMediaViewUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      archiveItemRepository: repositories.archiveItem,
    }),
    listMostViewedArchiveItems: new ListMostViewedArchiveItemsUseCase({
      archiveItemRepository: repositories.archiveItem,
    }),
    getStorageUsageByBoardTerm: new GetStorageUsageByBoardTermUseCase({
      archiveMediaRepository: repositories.archiveMedia,
      mediaAssetRepository: repositories.mediaAsset,
      boardTermRepository: repositories.boardTerm,
    }),
    getArchiveMediaCountsByEvent: new GetArchiveMediaCountsByEventUseCase({
      archiveItemRepository: repositories.archiveItem,
      archiveMediaRepository: repositories.archiveMedia,
    }),
    searchFamilyPersonCandidates: new SearchFamilyPersonCandidatesUseCase({
      familyPersonRepository: repositories.familyPerson,
      memberRepository: repositories.member,
    }),
    createFamilyPerson: new CreateFamilyPersonUseCase({
      familyPersonRepository: repositories.familyPerson,
      clock,
      idGenerator,
    }),
    updateFamilyPerson: new UpdateFamilyPersonUseCase({
      familyPersonRepository: repositories.familyPerson,
      clock,
    }),
    decideFamilyPersonLink: new DecideFamilyPersonLinkUseCase({
      familyPersonRepository: repositories.familyPerson,
      memberRepository: repositories.member,
      clock,
    }),
    createFamilyRelationship: new CreateFamilyRelationshipUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
      personFraternalRecordRepository: repositories.personFraternalRecord,
      clock,
      idGenerator,
    }),
    confirmFamilyRelationship: new ConfirmFamilyRelationshipUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      clock,
    }),
    declineFamilyRelationship: new DeclineFamilyRelationshipUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      clock,
    }),
    softDeleteFamilyRelationship: new SoftDeleteFamilyRelationshipUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
      clock,
    }),
    updateFamilyRelationshipLabel: new UpdateFamilyRelationshipLabelUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      clock,
    }),
    deleteFamilyPerson: new DeleteFamilyPersonUseCase({
      familyPersonRepository: repositories.familyPerson,
      familyRelationshipRepository: repositories.familyRelationship,
      clock,
    }),
    deriveFamilyKinships: new DeriveFamilyKinshipsUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
    }),
    listOwnerFamilyNetwork: new ListOwnerFamilyNetworkUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
    }),
    findSharedFamilyPersons: new FindSharedFamilyPersonsUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
      memberRepository: repositories.member,
    }),
    createPersonFraternalRecord: new CreatePersonFraternalRecordUseCase({
      personFraternalRecordRepository: repositories.personFraternalRecord,
      familyPersonRepository: repositories.familyPerson,
      clock,
      idGenerator,
    }),
    listParamasonicDirectory: new ListParamasonicDirectoryUseCase({
      personFraternalRecordRepository: repositories.personFraternalRecord,
      familyPersonRepository: repositories.familyPerson,
      memberRepository: repositories.member,
    }),
    listParamasonicMemberDirectory: new ListParamasonicMemberDirectoryUseCase({
      memberRepository: repositories.member,
      memberCentralProfileRepository: repositories.memberCentralProfile,
      publicationSettingsRepository: repositories.publicationSettings,
      boardTermRepository: repositories.boardTerm,
      boardPositionAssignmentRepository: repositories.boardPositionAssignment,
    }),
    ensureParamasonicRole: new EnsureParamasonicRoleUseCase({
      roleRepository: repositories.role,
      clock,
      idGenerator,
    }),
    ensureBibliotecarioRole: new EnsureBibliotecarioRoleUseCase({
      roleRepository: repositories.role,
      clock,
      idGenerator,
    }),
    backfillFraternidadeFeminina: new BackfillFraternidadeFemininaUseCase({
      familyRelationshipRepository: repositories.familyRelationship,
      familyPersonRepository: repositories.familyPerson,
      personFraternalRecordRepository: repositories.personFraternalRecord,
      clock,
      idGenerator,
    }),
    syncSpousesToParamasonicEntity: new SyncSpousesToParamasonicEntityUseCase({
      paramasonicEntityMemberRepository: repositories.paramasonicEntityMember,
      paramasonicEntityRepository: repositories.paramasonicEntity,
      memberRepository: repositories.member,
      clock,
      idGenerator,
    }),

    publishLegalDocumentVersion: new PublishLegalDocumentVersionUseCase({
      legalDocumentVersionRepository: repositories.legalDocumentVersion,
      auditLogRepository,
      clock,
      idGenerator,
    }),
    listLegalDocumentVersions: new ListLegalDocumentVersionsUseCase({
      legalDocumentVersionRepository: repositories.legalDocumentVersion,
    }),
    getLegalAcceptanceStatus: new GetLegalAcceptanceStatusUseCase({
      legalDocumentVersionRepository: repositories.legalDocumentVersion,
      legalDocumentAcceptanceRepository: repositories.legalDocumentAcceptance,
    }),
    recordLegalAcceptance: new RecordLegalAcceptanceUseCase({
      legalDocumentVersionRepository: repositories.legalDocumentVersion,
      legalDocumentAcceptanceRepository: repositories.legalDocumentAcceptance,
      hasher,
      clock,
      idGenerator,
    }),
    listLegalAcceptanceOverview: new ListLegalAcceptanceOverviewUseCase({
      legalDocumentVersionRepository: repositories.legalDocumentVersion,
      legalDocumentAcceptanceRepository: repositories.legalDocumentAcceptance,
      userRepository: repositories.user,
      memberRepository: repositories.member,
    }),
    listLegalAcceptanceHistoryForUser: new ListLegalAcceptanceHistoryForUserUseCase({
      legalDocumentAcceptanceRepository: repositories.legalDocumentAcceptance,
      userRepository: repositories.user,
    }),
  };

  return { db, repositories, businessRepositories, useCases };
}

export type ServerContainer = ReturnType<typeof createServerContainer>;
