import { timingSafeEqual } from 'node:crypto';

/**
 * Confere o segredo enviado pela automação do Wix. A ação "Enviar
 * requisição HTTP" do Wix Automations aceita parâmetros na URL, então o
 * segredo vai em `?token=` (ou no cabeçalho `x-vl6-token`, se preferido).
 */
export function isValidWixWebhookToken(
  received: string | null,
  expected: string | undefined,
): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

/**
 * Procura, no corpo enviado pelo Wix, o link da matéria publicada. O
 * formato depende de como a automação foi montada ("todos os dados" ou
 * campos escolhidos, aninhado ou não em `data`), então a busca percorre o
 * JSON e devolve o primeiro texto que seja um link de post do vl6.com.br.
 */
export function findWixPostUrl(payload: unknown, depth = 0): string | null {
  if (depth > 6 || payload === null || payload === undefined) return null;
  if (typeof payload === 'string') {
    return /^https?:\/\/(www\.)?vl6\.com\.br\/post\//i.test(payload.trim()) ? payload.trim() : null;
  }
  if (Array.isArray(payload)) {
    for (const value of payload) {
      const found = findWixPostUrl(value, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof payload === 'object') {
    for (const value of Object.values(payload as Record<string, unknown>)) {
      const found = findWixPostUrl(value, depth + 1);
      if (found) return found;
    }
  }
  return null;
}
