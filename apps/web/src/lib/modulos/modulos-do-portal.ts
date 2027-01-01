/**
 * Nomes e ordem dos módulos do Portal do Irmão VL6 (aprovados por Luís em
 * 01/01/2027, documento 41). Lista única: o menu do Irmão
 * (`portal-menu.ts`) e a Gestão (`admin-tool-directory.ts`) leem daqui,
 * para o mesmo assunto nunca ter dois nomes.
 */
export const MODULOS_DO_PORTAL = [
  { chave: 'irmaos', titulo: 'Irmãos e Gestões' },
  { chave: 'agenda', titulo: 'Agenda' },
  { chave: 'comunicacao', titulo: 'Comunicação' },
  { chave: 'memoria', titulo: 'Memória' },
  { chave: 'biblioteca', titulo: 'Biblioteca' },
  { chave: 'conhecimento', titulo: 'Conhecimento' },
  { chave: 'business', titulo: 'VL6 Business' },
  { chave: 'paramaconicas', titulo: 'Paramaçônicas' },
  { chave: 'cripta', titulo: 'Cripta' },
  { chave: 'administracao', titulo: 'Administração' },
] as const;

export type ModuloDoPortal = (typeof MODULOS_DO_PORTAL)[number]['chave'];

export const TITULO_DO_MODULO = Object.fromEntries(
  MODULOS_DO_PORTAL.map((modulo) => [modulo.chave, modulo.titulo]),
) as Record<ModuloDoPortal, string>;
