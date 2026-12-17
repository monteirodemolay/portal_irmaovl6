/**
 * Regra de pastas do Wix Media (docs/architecture/27-fotos-no-wix-media.md).
 *
 * Nada fica solto na raiz do Gerenciador de Mídia. Toda foto ou arquivo que
 * o Portal envia ao Wix cai em uma destas árvores:
 *
 *   AAAA / MM - Mês / AAAA-MM-DD Nome do evento ou da publicação
 *   AAAA / MM - Mês / Categoria            (envio do mês sem evento, ex.: capas)
 *   Institucional / Categoria               (logos, brasões, fotos de capa do site)
 *   Portal do Irmão - Restrito / Categoria  (dados pessoais: anexos)
 *   Fotos de perfil / Nome do Irmão         (só a foto de perfil vigente)
 *
 * Datas sempre no fuso de Brasília, para que uma sessão de domingo à noite
 * não caia no dia seguinte por causa do UTC.
 */

export const WIX_MEDIA_TIME_ZONE = 'America/Sao_Paulo';
export const WIX_MEDIA_INSTITUCIONAL_FOLDER = 'Institucional';
export const WIX_MEDIA_RESTRITO_FOLDER = 'Portal do Irmão - Restrito';

export const WIX_MEDIA_MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export type WixMediaDestino =
  /** Fotos de um evento ou de uma publicação (notícia, Palavra), na data dele. */
  | { tipo: 'evento'; data: Date; titulo: string }
  /** Envio do mês que não pertence a um evento (ex.: capas de evento sem evento ainda). */
  | { tipo: 'mes'; data: Date; categoria: string }
  /** Identidade visual e peças fixas do site. */
  | { tipo: 'institucional'; categoria: string }
  /** Dados pessoais (anexos de situação, família). */
  | { tipo: 'restrito'; categoria: string }
  /** Foto de perfil vigente do Irmão: uma pasta por Irmão, troca substitui a anterior. */
  | { tipo: 'perfil'; nomeIrmao: string };

const MAX_SEGMENT_LENGTH = 80;

/** Limpa um nome de pasta: sem barras, sem espaços repetidos, até 80 caracteres. */
export function cleanWixFolderName(value: string): string {
  const cleaned = value
    .normalize('NFC')
    .replace(/[\\/]+/g, '-')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= MAX_SEGMENT_LENGTH) return cleaned || 'Sem título';
  return cleaned.slice(0, MAX_SEGMENT_LENGTH).replace(/[\s-]+$/, '');
}

export interface WixMediaDateParts {
  ano: string;
  mes: string;
  dia: string;
}

export function wixMediaDateParts(date: Date): WixMediaDateParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIX_MEDIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return { ano: get('year'), mes: get('month'), dia: get('day') };
}

/** "12 - Dezembro" */
export function wixMediaMonthFolder(mes: string): string {
  const index = Number(mes) - 1;
  const name = WIX_MEDIA_MONTH_NAMES[index] ?? 'Sem mês';
  return `${mes} - ${name}`;
}

/** Caminho de pastas (da raiz para dentro) onde o arquivo deve ficar. */
export function buildWixMediaFolderPath(destino: WixMediaDestino): string[] {
  switch (destino.tipo) {
    case 'institucional':
      return [WIX_MEDIA_INSTITUCIONAL_FOLDER, cleanWixFolderName(destino.categoria)];
    case 'restrito':
      return [WIX_MEDIA_RESTRITO_FOLDER, cleanWixFolderName(destino.categoria)];
    case 'perfil':
      return ['Fotos de perfil', cleanWixFolderName(destino.nomeIrmao)];
    case 'mes': {
      const { ano, mes } = wixMediaDateParts(destino.data);
      return [ano, wixMediaMonthFolder(mes), cleanWixFolderName(destino.categoria)];
    }
    case 'evento': {
      const { ano, mes, dia } = wixMediaDateParts(destino.data);
      return [
        ano,
        wixMediaMonthFolder(mes),
        cleanWixFolderName(`${ano}-${mes}-${dia} ${destino.titulo}`),
      ];
    }
  }
}
