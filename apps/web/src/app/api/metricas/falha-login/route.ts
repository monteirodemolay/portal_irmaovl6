import { NextResponse, type NextRequest } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@vl6/infra';
import { descreverAparelho } from '@/lib/audit/descrever-aparelho';
import { COLECAO_FALHAS_LOGIN } from '@/modules/metricas/lib/colecoes';

export const runtime = 'nodejs';

/** Limite simples por instância, contra enxurrada de avisos falsos. */
const recentes = new Map<string, number[]>();

function passouDoLimite(ip: string): boolean {
  const agora = Date.now();
  const lista = (recentes.get(ip) ?? []).filter((t) => agora - t < 10 * 60 * 1000);
  lista.push(agora);
  recentes.set(ip, lista);
  return lista.length > 20;
}

/**
 * Registra uma tentativa de login que falhou: e-mail digitado, motivo,
 * aparelho e IP. Nunca a senha. Aparece em Métricas › Falhas.
 */
export async function POST(request: NextRequest) {
  try {
    const corpo = (await request.json().catch(() => null)) as {
      email?: unknown;
      motivo?: unknown;
    } | null;
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'desconhecido';
    if (passouDoLimite(ip)) return new NextResponse(null, { status: 204 });
    const email =
      typeof corpo?.email === 'string' ? corpo.email.trim().toLowerCase().slice(0, 120) : '';
    const motivo = typeof corpo?.motivo === 'string' ? corpo.motivo.slice(0, 80) : 'desconhecido';
    await getAdminFirestore()
      .collection(COLECAO_FALHAS_LOGIN)
      .add({
        email,
        motivo,
        ip,
        dispositivo: descreverAparelho(request.headers.get('user-agent')),
        timestamp: Timestamp.now(),
      });
  } catch {
    // nunca atrapalha o login
  }
  return new NextResponse(null, { status: 204 });
}
