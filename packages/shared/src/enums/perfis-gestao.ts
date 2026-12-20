import type { BoardPositionKey } from './governance';
import { DEFAULT_ROLE_PERMISSIONS, type PermissionKey } from './rbac';

/**
 * Perfis da Gestão VL6 (decisão de Luís, 19/12/2026). Cada perfil abre os
 * módulos de uma função; um Irmão pode ter vários e os acessos se somam
 * ao papel dele. Venerável, Secretário e Tesoureiro vêm sozinhos pelo
 * cargo na Gestão vigente; os demais são dados pela Administração.
 */
export const PERFIL_GESTAO_KEYS = [
  'veneravel',
  'secretario',
  'tesoureiro',
  'comunicacao',
  'bibliotecario',
  'acervo',
  'administracao',
] as const;
export type PerfilGestaoKey = (typeof PERFIL_GESTAO_KEYS)[number];

export interface PerfilGestao {
  chave: PerfilGestaoKey;
  nome: string;
  descricao: string;
  /** Permissões que o perfil soma ao papel do Irmão. */
  permissoes: PermissionKey[];
}

const ADMIN = DEFAULT_ROLE_PERMISSIONS.admin;
const FORA_DO_VENERAVEL = new Set<PermissionKey>([
  'tenant:manage',
  'branding:manage',
  'role:manage',
  'legalDocument:manage',
]);

export const PERFIS_GESTAO: Record<PerfilGestaoKey, PerfilGestao> = {
  veneravel: {
    chave: 'veneravel',
    nome: 'Venerável',
    descricao: 'Todos os módulos da Loja, com a Palavra do Venerável em destaque.',
    permissoes: [...ADMIN.filter((p) => !FORA_DO_VENERAVEL.has(p)), 'auditLog:read'],
  },
  secretario: {
    chave: 'secretario',
    nome: 'Secretário',
    descricao: 'Irmãos, Gestões, agenda, publicações e Auditoria.',
    permissoes: [
      'member:manage',
      // Ficha única (20/12/2026): o Secretário edita a ficha inteira,
      // inclusive apresentação, currículo, redes e consentimentos.
      'memberCentral:manage',
      'boardTerm:manage',
      'committee:manage',
      'honor:manage',
      'paramasonicEntity:manage',
      'event:manage',
      'news:manage',
      'announcement:manage',
      'gallery:manage',
      'communication:manage',
      'notification:manage',
      'user:read',
      'auditLog:read',
    ],
  },
  tesoureiro: {
    chave: 'tesoureiro',
    nome: 'Tesoureiro',
    descricao: 'Leitura dos cadastros dos Irmãos e Auditoria.',
    permissoes: ['member:read', 'member:export', 'boardTerm:read', 'user:read', 'auditLog:read'],
  },
  comunicacao: {
    chave: 'comunicacao',
    nome: 'Comunicação',
    descricao: 'Notícias, avisos, artes, frases, links e o Site.',
    permissoes: [
      'news:manage',
      'announcement:manage',
      'communication:manage',
      'notification:manage',
      'quote:manage',
      'link:manage',
      'gallery:manage',
      'event:create',
      'event:update',
      'event:publish',
    ],
  },
  bibliotecario: {
    chave: 'bibliotecario',
    nome: 'Bibliotecário',
    descricao: 'Biblioteca e, do cadastro, nome e contato para o empréstimo.',
    permissoes: ['libraryItem:manage', 'member:read'],
  },
  acervo: {
    chave: 'acervo',
    nome: 'Acervo',
    descricao: 'Documentos, fotografias, coleções, exposições e Conhecimento.',
    permissoes: [
      'archiveCollection:manage',
      'archiveRelation:manage',
      'archiveExhibition:manage',
      'archiveCatalog:manage',
      'archiveContribution:manage',
      'archiveItem:manage',
      'mediaAsset:manage',
      'archiveMedia:manage',
      'file:manage',
      'gallery:manage',
      'familyLegacy:manage',
      'knowledge:manage',
    ],
  },
  administracao: {
    chave: 'administracao',
    nome: 'Administração',
    descricao: 'Todos os módulos, mais Portal e Sistema, acessos e perfis.',
    permissoes: [...ADMIN],
  },
};

/** Perfil que o cargo da Gestão vigente dá sozinho. */
export const PERFIL_DO_CARGO: Partial<Record<BoardPositionKey, PerfilGestaoKey>> = {
  veneravel_mestre: 'veneravel',
  secretario: 'secretario',
  tesoureiro: 'tesoureiro',
};

export function isPerfilGestaoKey(value: string): value is PerfilGestaoKey {
  return (PERFIL_GESTAO_KEYS as readonly string[]).includes(value);
}

/** Soma, sem repetir, as permissões de vários perfis às de um papel. */
export function somarPermissoes(
  base: readonly PermissionKey[],
  perfis: readonly PerfilGestaoKey[],
): PermissionKey[] {
  const todas = new Set<PermissionKey>(base);
  for (const perfil of perfis) for (const p of PERFIS_GESTAO[perfil].permissoes) todas.add(p);
  return [...todas];
}
