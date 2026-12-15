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

/**
 * ID do post no corpo do aviso. O gatilho "Novo post publicado" manda `id`
 * no topo dos dados da automação (aninhado em `data` por padrão). Serve ao
 * anti-laço: matéria que o Portal publicou no Wix guarda o mesmo ID em
 * `wixPostId`.
 */
export function findWixPostId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const record = payload as Record<string, unknown>;
  const data = record.data;
  const source =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : record;
  const id = source.id;
  return typeof id === 'string' && /^[0-9a-f-]{16,64}$/i.test(id.trim()) ? id.trim() : null;
}
