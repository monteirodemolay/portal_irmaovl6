// Nome em português de cada permissão, para a Gestão ler sem código interno.
// O identificador técnico (recurso:ação) continua sendo a fonte de verdade.
const RECURSO: Record<string, string> = {
  knowledge: 'Conhecimento',
  tenant: 'Dados da Loja',
  branding: 'Identidade visual',
  member: 'Cadastro dos Irmãos',
  boardTerm: 'Gestões e cargos',
  committee: 'Comissões',
  file: 'Documentos',
  libraryItem: 'Biblioteca',
  event: 'Agenda e sessões',
  news: 'Notícias',
  announcement: 'Avisos',
  gallery: 'Galeria de fotos',
  link: 'Links úteis',
  user: 'Contas de acesso',
  role: 'Papéis e permissões',
  auditLog: 'Auditoria',
  memberDirectory: 'Comunidade VL6',
  memberCentral: 'Perfis publicados',
  archiveCollection: 'Coleções do Acervo',
  archiveRelation: 'Relações do Acervo',
  archiveExhibition: 'Exposições',
  archiveCatalog: 'Catalogação do Acervo',
  archiveContribution: 'Contribuições dos Irmãos',
  archiveItem: 'Itens do Acervo',
  archiveMedia: 'Mídias dos itens do Acervo',
  mediaAsset: 'Arquivos de mídia',
  quote: 'Frases do dia',
  familyLegacy: 'Família e Legado',
  paramasonicCommunity: 'Comunidade paramaçônica',
  paramasonicEntity: 'Entidades paramaçônicas',
  notification: 'Notificações',
  communication: 'Comunicação e artes',
  honor: 'Honrarias',
  legalDocument: 'Termos e Privacidade',
};

const ACAO: Record<string, string> = {
  manage: 'gerir',
  read: 'ver',
  create: 'criar',
  update: 'editar',
  delete: 'excluir',
};

export function rotuloDaPermissao(chave: string): string {
  const [recurso = '', acao = ''] = chave.split(':');
  return `${RECURSO[recurso] ?? recurso}: ${ACAO[acao] ?? acao}`;
}

const PAPEL: Record<string, string> = {
  super_admin: 'Administrador geral',
  admin: 'Administrador da Loja',
  membro: 'Irmão',
  paramaconica: 'Acesso paramaçônico',
  bibliotecario: 'Bibliotecário',
};

export function rotuloDoPapel(nome: string): string {
  return PAPEL[nome] ?? nome;
}
