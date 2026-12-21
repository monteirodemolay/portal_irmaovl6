import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { NextResponse, type NextRequest } from 'next/server';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { carregarPainel } from '@/modules/metricas/lib/carregar-painel';
import { lerPeriodo } from '@/modules/metricas/lib/painel';
import { RelatorioMetricasPdf } from '@/modules/metricas/reports/relatorio-pdf';
import { montarRelatorioXlsx } from '@/modules/metricas/reports/relatorio-xlsx';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Brasão da Loja para a capa do PDF, lido do próprio site (sem gravar nada). */
async function lerBrasao(origem: string): Promise<string | null> {
  try {
    const r = await fetch(`${origem}/branding/brasao.png`, { cache: 'force-cache' });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return `data:image/png;base64,${b.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Relatório do Painel de Métricas: `formato=pdf` (só números, para mostrar
 * em sessão) ou `formato=xlsx` (dados tratados, com nomes). Mesmo período
 * do Painel (`dias`, `mes` ou `de`/`ate`). Só Administração.
 */
export async function GET(request: NextRequest) {
  const session = await requirePagePermission('tenant:manage');
  const p = request.nextUrl.searchParams;
  const formato = p.get('formato');
  if (formato !== 'pdf' && formato !== 'xlsx') {
    return NextResponse.json({ error: 'Formato inválido.' }, { status: 400 });
  }
  const periodo = lerPeriodo(Object.fromEntries(p.entries()));
  const [dados, tenant] = await Promise.all([
    carregarPainel(session.authContext.tenantId, periodo),
    getCurrentTenant().catch(() => null),
  ]);
  const nomeDaLoja = tenant?.tenant.nome ?? 'Loja Maçônica Verdadeira Luz nº 06';
  const sufixo = periodo.mes ?? `${periodo.dias[0]}_a_${periodo.dias[periodo.dias.length - 1]}`;
  const nome = `metricas-vl6-${sufixo}.${formato}`;
  const cabecalhos = {
    'Content-Disposition': `attachment; filename="${nome}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };

  if (formato === 'xlsx') {
    const buffer = await montarRelatorioXlsx(dados, nomeDaLoja);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        ...cabecalhos,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });
  }

  const brasao = await lerBrasao(request.nextUrl.origin);
  const documento = createElement(RelatorioMetricasPdf, {
    dados,
    brasao,
    nomeDaLoja,
  }) as unknown as Parameters<typeof renderToBuffer>[0];
  const buffer = await renderToBuffer(documento);
  return new NextResponse(new Uint8Array(buffer), {
    headers: { ...cabecalhos, 'Content-Type': 'application/pdf' },
  });
}
