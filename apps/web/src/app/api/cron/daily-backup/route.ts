import { NextResponse, type NextRequest } from 'next/server';
import { withApiLogging } from '@/lib/api/with-api-logging';
import { requireCronSecret } from '@/lib/api/require-cron-secret';
import { executarBackup } from './executar-backup';
import { unirFamilia } from './unir-familia';

const ROUTE = 'GET /api/cron/daily-backup';

// A cópia completa de domingo lê o banco inteiro: precisa do tempo máximo.
export const maxDuration = 300;

/** Backup diário do Firestore. O que ele copia e como restaurar: `executar-backup.ts`. */
export const GET = withApiLogging(ROUTE, async (request: NextRequest) => {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const completo = request.nextUrl.searchParams.get('completo') === '1';
  const { dia, tipo, colecoes } = await executarBackup({ completo, origem: ROUTE });
  await unirFamilia();
  return NextResponse.json({ data: dia, tipo, colecoes });
});
