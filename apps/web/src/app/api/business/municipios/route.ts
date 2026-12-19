import { NextResponse, type NextRequest } from 'next/server';
import { municipiosDaUf } from '@/lib/business/municipios';

export const runtime = 'nodejs';

/**
 * Lista pública de municípios do IBGE de uma UF, usada nas listas de
 * cidade do VL6 Business. Dado público, sem dado pessoal.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const uf = request.nextUrl.searchParams.get('uf') ?? '';
  const cidades = municipiosDaUf(uf);
  if (cidades.length === 0) return NextResponse.json({ error: 'uf inválida' }, { status: 400 });
  return NextResponse.json(
    { cidades },
    { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  );
}
