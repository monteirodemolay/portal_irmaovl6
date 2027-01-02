import { NextResponse } from 'next/server';
import { hasPermission } from '@vl6/domain';
import { getAdminFirestore } from '@vl6/infra';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import mapping from '@/lib/media/blob-to-wix-map.json';
import { COLECOES_DO_BACKUP } from '../../cron/daily-backup/colecoes-do-backup';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/**
 * Inventário SOMENTE LEITURA dos registros que ainda apontam para o Vercel
 * Blob (suspenso desde 15/12/2026). Percorre as coleções da cópia de
 * segurança, procura em qualquer campo (até 6 níveis) por endereço do Blob ou
 * chave de armazenamento antiga (`tenants/...` sem o prefixo `wix:`) e lista
 * o que achou. Não grava nada, não baixa arquivo e não chama o Blob.
 * Só para quem tem `tenant:manage`. Custo: uma leitura de Firestore por
 * documento das coleções percorridas.
 */

const BLOB_MARK = 'blob.vercel-storage.com';
const MAX_DOCS_PER_COLLECTION = 10_000;
const MAX_REFS = 600;
const MAX_DEPTH = 6;

type Ref = {
  colecao: string;
  id: string;
  campo: string;
  tipo: 'url_blob' | 'chave_blob' | 'provider_blob';
  valor: string;
  noMapaWix: boolean;
  /** Só em mediaAssets: dados para achar a cópia no Wix por tamanho e dimensões. */
  meta?: {
    nome: string;
    bytes: number;
    sha256: string;
    largura: number | null;
    altura: number | null;
  };
};

function tail(value: string): string {
  const clean = value.replace(/^https?:\/\//, '');
  return clean.length > 110 ? `${clean.slice(0, 40)}...${clean.slice(-60)}` : clean;
}

function walk(
  value: unknown,
  path: string,
  depth: number,
  out: Array<Omit<Ref, 'colecao' | 'id' | 'noMapaWix'>>,
): void {
  if (depth > MAX_DEPTH || value == null) return;
  if (typeof value === 'string') {
    const leaf = path.split('.').pop() ?? '';
    if (value.includes(BLOB_MARK)) {
      out.push({ campo: path, tipo: 'url_blob', valor: tail(value) });
    } else if (/^(storageKey|posterStorageKey|key)$/i.test(leaf) && /^tenants\//.test(value)) {
      out.push({ campo: path, tipo: 'chave_blob', valor: tail(value) });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.slice(0, 200).forEach((item, i) => walk(item, `${path}[${i}]`, depth + 1, out));
    return;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (obj.provider === 'vercel_blob' && typeof obj.storageKey === 'string') {
      out.push({ campo: `${path}.provider`, tipo: 'provider_blob', valor: tail(obj.storageKey) });
    }
    for (const [k, v] of Object.entries(obj)) walk(v, path ? `${path}.${k}` : k, depth + 1, out);
  }
}

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const session = await getCurrentSession();
  if (!session || !hasPermission(session.authContext, 'tenant:manage')) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403, headers });
  }
  const db = getAdminFirestore();
  const mapaAssets = new Set(Object.keys(mapping.mediaAssets));
  const mapaMembros = new Set(Object.keys(mapping.memberPhotos));
  const refs: Ref[] = [];
  const porColecao: Array<{
    colecao: string;
    docs: number;
    comReferencia: number;
    truncado: boolean;
    erro?: string;
  }> = [];
  let totalDocs = 0;
  let totalReferencias = 0;

  for (const colecao of COLECOES_DO_BACKUP) {
    try {
      const snap = await db.collection(colecao).limit(MAX_DOCS_PER_COLLECTION).get();
      let comReferencia = 0;
      for (const doc of snap.docs) {
        const found: Array<Omit<Ref, 'colecao' | 'id' | 'noMapaWix'>> = [];
        walk(doc.data(), '', 0, found);
        if (found.length === 0) continue;
        comReferencia++;
        totalReferencias += found.length;
        const noMapaWix =
          (colecao === 'mediaAssets' && mapaAssets.has(doc.id)) ||
          (colecao === 'members' && mapaMembros.has(doc.id));
        const d = doc.data();
        const meta =
          colecao === 'mediaAssets'
            ? {
                nome: String(d.originalName ?? ''),
                bytes: Number(d.size ?? 0),
                sha256: String(d.sha256 ?? ''),
                largura: typeof d.width === 'number' ? d.width : null,
                altura: typeof d.height === 'number' ? d.height : null,
              }
            : undefined;
        for (const f of found) {
          if (colecao !== 'auditLogs') {
            if (refs.length < MAX_REFS)
              refs.push({ colecao, id: doc.id, noMapaWix, ...f, ...(meta ? { meta } : {}) });
          }
        }
      }
      totalDocs += snap.size;
      porColecao.push({
        colecao,
        docs: snap.size,
        comReferencia,
        truncado: snap.size >= MAX_DOCS_PER_COLLECTION,
      });
    } catch (error) {
      porColecao.push({
        colecao,
        docs: 0,
        comReferencia: 0,
        truncado: false,
        erro: (error as Error).message.slice(0, 120),
      });
    }
  }

  return NextResponse.json(
    {
      geradoEm: new Date().toISOString(),
      totalDocsLidos: totalDocs,
      totalReferencias,
      referenciasListadas: refs.length,
      porColecao: porColecao.filter((c) => c.comReferencia > 0 || c.erro),
      colecoesPercorridas: porColecao.length,
      referencias: refs,
    },
    { headers },
  );
}
