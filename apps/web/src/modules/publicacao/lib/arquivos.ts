import type { ArchiveMediaTypeKey } from '@vl6/shared';

const NOMES: Array<[ArchiveMediaTypeKey, string, string]> = [
  ['foto', 'foto', 'fotos'],
  ['video', 'vídeo', 'vídeos'],
  ['audio', 'áudio', 'áudios'],
  ['documento', 'documento', 'documentos'],
];

/** "6 fotos e 1 documento"; vazio quando não há arquivos. */
export function contarArquivos(tipos: ArchiveMediaTypeKey[]): string {
  const partes = NOMES.map(([tipo, um, varios]) => {
    const total = tipos.filter((item) => item === tipo).length;
    return total ? `${total} ${total === 1 ? um : varios}` : '';
  }).filter(Boolean);
  if (partes.length < 2) return partes[0] ?? '';
  return `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`;
}
