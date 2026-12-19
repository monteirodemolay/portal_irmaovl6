import { randomUUID } from 'node:crypto';
import type { BusinessPageInput, BusinessPageKind } from '@vl6/domain';
import { isSiglaUf } from '@/lib/business/ufs';

/** Leitura tolerante de formulários do VL6 Business. */
export function texto(form: FormData, campo: string, max = 2000): string | null {
  const valor = form.get(campo);
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim().slice(0, max);
  return limpo ? limpo : null;
}

export function obrigatorio(form: FormData, campo: string, max = 300): string {
  return texto(form, campo, max) ?? '';
}

/** Sigla da UF do formulário, só se for uma das 27 do IBGE. */
export function ufDe(form: FormData, campo = 'uf'): string | null {
  const v = texto(form, campo, 2)?.toUpperCase() ?? null;
  return v && isSiglaUf(v) ? v : null;
}

export function numero(form: FormData, campo: string): number | null {
  const valor = texto(form, campo, 30);
  if (!valor) return null;
  const n = Number(valor.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function marcado(form: FormData, campo: string): boolean {
  return form.get(campo) === 'on' || form.get(campo) === 'true';
}

/** Listas editadas na tela chegam como JSON num campo escondido. */
export function lista<T extends object>(
  form: FormData,
  campo: string,
  limpar: (item: Record<string, unknown>) => T | null,
  max = 50,
): T[] {
  const bruto = form.get(campo);
  if (typeof bruto !== 'string' || !bruto.trim()) return [];
  try {
    const dados = JSON.parse(bruto) as unknown;
    if (!Array.isArray(dados)) return [];
    return dados
      .slice(0, max)
      .map((item) =>
        item && typeof item === 'object' ? limpar(item as Record<string, unknown>) : null,
      )
      .filter((item): item is T => item !== null);
  } catch {
    return [];
  }
}

export function str(item: Record<string, unknown>, campo: string, max = 500): string | null {
  const valor = item[campo];
  if (typeof valor !== 'string' && typeof valor !== 'number') return null;
  const limpo = String(valor).trim().slice(0, max);
  return limpo ? limpo : null;
}

export function idDe(item: Record<string, unknown>): string {
  const id = item.id;
  return typeof id === 'string' && /^[\w-]{4,60}$/.test(id) ? id : randomUUID();
}

/** Link seguro: só http(s). */
export function link(valor: string | null): string | null {
  if (!valor) return null;
  const comProtocolo = /^https?:\/\//i.test(valor) ? valor : `https://${valor}`;
  try {
    const url = new URL(comProtocolo);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function youtube(valor: string | null): string | null {
  const url = link(valor);
  if (!url) return null;
  const host = new URL(url).hostname.replace(/^www\./, '');
  return ['youtube.com', 'm.youtube.com', 'youtu.be'].includes(host) ? url : null;
}

/** Página nova só com nome e tipo; o resto o Irmão completa depois. */
export function paginaVazia(tipo: BusinessPageKind, nome: string): BusinessPageInput {
  return {
    tipo,
    nome,
    categoria: tipo === 'orgao' ? 'Órgão público' : null,
    cidade: null,
    endereco: null,
    telefone: null,
    whatsapp: null,
    email: null,
    site: null,
    instagram: null,
    facebook: null,
    linkedin: null,
    horario: null,
    sobre: null,
    fundacao: null,
    missao: null,
    diferenciais: null,
    regioesAtendidas: null,
    linhaFornecimento: null,
    cnpj: null,
    razaoSocial: null,
    logoUrl: null,
    catalogoUrl: null,
    catalogoNome: null,
    portfolio: [],
    registros: [],
    equipe: [],
    produtos: [],
    unidades: [],
    beneficio: null,
  };
}
