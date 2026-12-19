/**
 * Descreve o aparelho a partir do User-Agent, em palavras simples
 * ("Celular · Android · Chrome"). Sem biblioteca: cobre os casos comuns e
 * cai em "Outro" quando não reconhece.
 */
export interface Aparelho {
  tipo: 'Celular' | 'Tablet' | 'Computador' | 'Robô' | 'Outro';
  sistema: string;
  navegador: string;
}

export function lerAparelho(ua: string | null | undefined): Aparelho {
  const s = ua ?? '';
  if (!s) return { tipo: 'Outro', sistema: 'Desconhecido', navegador: 'Desconhecido' };
  if (/bot|crawler|spider|crawling|facebookexternalhit|whatsapp|preview/i.test(s)) {
    return { tipo: 'Robô', sistema: 'Robô', navegador: 'Robô' };
  }
  const tablet = /ipad|tablet|(android(?!.*mobile))/i.test(s);
  const celular = !tablet && /mobile|iphone|android/i.test(s);
  const tipo: Aparelho['tipo'] = tablet ? 'Tablet' : celular ? 'Celular' : 'Computador';

  let sistema = 'Outro';
  if (/android/i.test(s)) sistema = 'Android';
  else if (/iphone|ipad|ipod/i.test(s)) sistema = 'iPhone/iPad';
  else if (/windows/i.test(s)) sistema = 'Windows';
  else if (/mac os x|macintosh/i.test(s)) sistema = 'Mac';
  else if (/linux/i.test(s)) sistema = 'Linux';

  let navegador = 'Outro';
  if (/edg\//i.test(s)) navegador = 'Edge';
  else if (/opr\/|opera/i.test(s)) navegador = 'Opera';
  else if (/samsungbrowser/i.test(s)) navegador = 'Samsung Internet';
  else if (/firefox|fxios/i.test(s)) navegador = 'Firefox';
  else if (/chrome|crios/i.test(s)) navegador = 'Chrome';
  else if (/safari/i.test(s)) navegador = 'Safari';

  return { tipo, sistema, navegador };
}

export function descreverAparelho(ua: string | null | undefined): string | null {
  if (!ua) return null;
  const a = lerAparelho(ua);
  return `${a.tipo} · ${a.sistema} · ${a.navegador}`;
}
