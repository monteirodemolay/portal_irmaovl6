import ExcelJS from 'exceljs';
import type { DadosDoPainel } from '../lib/carregar-painel';
import { DIAS_AFASTADO, ordenar, paginasComNome, somaDoMapa, telasDosIrmaos } from '../lib/painel';
import { DIAS_DA_SEMANA } from '../lib/rotulos';

/**
 * Excel do Painel de Métricas (fase 2, aprovado por Luís em 20/12/2026):
 * uma aba por assunto, com os dados já tratados. É o único relatório com
 * nomes de Irmãos, e só a Administração consegue gerá-lo.
 */

const AZUL = 'FF0B1F3A';
const CREME = 'FFFBF7EC';

function aba(
  wb: ExcelJS.Workbook,
  nome: string,
  colunas: { header: string; key: string; width: number }[],
) {
  const ws = wb.addWorksheet(nome, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = colunas;
  const cab = ws.getRow(1);
  cab.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cab.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } };
  cab.alignment = { vertical: 'middle', wrapText: true };
  cab.height = 22;
  return ws;
}

function dataBr(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

function irmaosNoDia(x: DadosDoPainel['dias'][number]): number {
  return new Set(
    [x.portal, x.siteIrmaos, x.gestao].flatMap((b) =>
      Object.entries(b.irmaos)
        .filter(([, n]) => n > 0)
        .map(([id]) => id),
    ),
  ).size;
}

export async function montarRelatorioXlsx(d: DadosDoPainel, nomeDaLoja: string): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = nomeDaLoja;
  wb.created = new Date(d.geradoEm);
  const ind = d.indicadores;

  const resumo = aba(wb, 'Resumo', [
    { header: 'Indicador', key: 'a', width: 52 },
    { header: 'Período atual', key: 'b', width: 18 },
    { header: 'Período anterior', key: 'c', width: 18 },
  ]);
  resumo.addRows([
    ['Período', d.periodo.rotulo, d.periodo.rotuloAnterior],
    ['Irmãos com conta ativa', ind.contas, ''],
    ['Irmãos que entraram', ind.irmaosQueEntraram, ''],
    ['Adesão (%)', ind.adesao, ind.adesaoAnterior ?? 'sem base'],
    ['Irmãos que entraram 4 dias ou mais', ind.frequentes, ''],
    ['Irmãos que entraram 1 a 3 dias', ind.poucosDias, ''],
    ['Visitas do público ao Site', ind.visitas, ind.visitasAnterior ?? 'sem base'],
    ['Páginas por visita do público', ind.paginasPorVisita, ''],
    ['Contatos pelo Site', ind.contatos, ind.contatosAnterior ?? 'sem base'],
    ['Leitura dos Avisos (%)', ind.leitura ?? '', ind.leituraAnterior ?? ''],
    ['Páginas do Site abertas por Irmãos logados', d.total.siteIrmaos.total, ''],
    ['Telas da Gestão abertas', d.total.gestao.total, ''],
    [
      `Irmãos afastados (${DIAS_AFASTADO} dias ou mais) ou que nunca entraram`,
      d.afastados.length,
      '',
    ],
  ]);
  resumo.addRow([]);
  resumo.addRow(['O que os números dizem']).font = { bold: true };
  for (const l of d.leituras) resumo.addRow([l]);
  resumo.addRow([]);
  resumo.addRow([`Emitido em ${dataBr(d.geradoEm)} · ${nomeDaLoja}`]).font = {
    italic: true,
    color: { argb: 'FF5B687D' },
  };

  const dias = aba(wb, 'Dias', [
    { header: 'Dia', key: 'dia', width: 12 },
    { header: 'Dia da semana', key: 'semana', width: 14 },
    { header: 'Irmãos que entraram', key: 'irmaos', width: 14 },
    { header: 'Páginas do Portal', key: 'portal', width: 14 },
    { header: 'Páginas do Site (Irmãos logados)', key: 'siteIrmaos', width: 18 },
    { header: 'Telas da Gestão', key: 'gestao', width: 12 },
    { header: 'Visitas do público', key: 'visitas', width: 14 },
    { header: 'Páginas do público', key: 'site', width: 14 },
    { header: 'Contatos', key: 'contatos', width: 10 },
  ]);
  for (const x of d.dias) {
    dias.addRow({
      dia: x.dia.split('-').reverse().join('/'),
      semana: DIAS_DA_SEMANA[x.semana] ?? '',
      irmaos: irmaosNoDia(x),
      portal: x.portal.total,
      siteIrmaos: x.siteIrmaos.total,
      gestao: x.gestao.total,
      visitas: x.site.visitas,
      site: x.site.total,
      contatos: somaDoMapa(x.site.contatos),
    });
  }

  const irmaos = aba(wb, 'Irmãos', [
    { header: 'Irmão', key: 'nome', width: 40 },
    { header: 'Último acesso', key: 'ultimo', width: 18 },
    { header: 'Dias em que entrou no período', key: 'dias', width: 16 },
    { header: 'Situação', key: 'situacao', width: 28 },
  ]);
  const afastados = new Set(d.afastados.map((a) => a.userId));
  for (const i of [...d.irmaos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) {
    irmaos.addRow({
      nome: i.nome,
      ultimo: i.ultimoAcesso ? dataBr(i.ultimoAcesso) : 'nunca entrou',
      dias: i.diasNoPeriodo,
      situacao: !i.ultimoAcesso
        ? 'Nunca entrou'
        : afastados.has(i.userId)
          ? `Afastado (${DIAS_AFASTADO} dias ou mais)`
          : i.diasNoPeriodo >= 4
            ? 'Frequente (4 dias ou mais)'
            : i.diasNoPeriodo > 0
              ? 'Entrou de 1 a 3 dias'
              : 'Não entrou no período',
    });
  }

  const paginas = aba(wb, 'Páginas', [
    { header: 'Onde', key: 'onde', width: 26 },
    { header: 'Página', key: 'pagina', width: 46 },
    { header: 'Vezes', key: 'n', width: 10 },
  ]);
  for (const p of telasDosIrmaos(d.total, 50))
    paginas.addRow({ onde: 'Irmãos (Portal e Site)', pagina: p.rotulo, n: p.valor });
  for (const p of paginasComNome(d.total.site.paginas, 50))
    paginas.addRow({ onde: 'Público do Site', pagina: p.rotulo, n: p.valor });
  for (const p of paginasComNome(d.total.site.entradas, 50))
    paginas.addRow({ onde: 'Entrada do público', pagina: p.rotulo, n: p.valor });

  const origens = aba(wb, 'Origens e contatos', [
    { header: 'Tipo', key: 'tipo', width: 18 },
    { header: 'Nome', key: 'nome', width: 30 },
    { header: 'Quantidade', key: 'n', width: 12 },
  ]);
  for (const o of ordenar(d.total.site.origens, 50))
    origens.addRow({ tipo: 'Origem da visita', nome: o.rotulo, n: o.valor });
  for (const c of ['WhatsApp', 'E-mail', 'Telefone', 'Formulário']) {
    origens.addRow({ tipo: 'Contato', nome: c, n: d.total.site.contatos[c] ?? 0 });
  }
  for (const t of ordenar(d.total.site.tipos, 10))
    origens.addRow({ tipo: 'Aparelho', nome: t.rotulo, n: t.valor });

  const horarios = aba(wb, 'Horários', [
    { header: 'Dia da semana', key: 's', width: 14 },
    ...Array.from({ length: 24 }, (_, h) => ({ header: `${h}h`, key: `h${h}`, width: 6 })),
  ]);
  d.calor.forEach((linha, sem) => {
    horarios.addRow({
      s: DIAS_DA_SEMANA[sem],
      ...Object.fromEntries(linha.map((v, h) => [`h${h}`, v])),
    });
  });

  const avisos = aba(wb, 'Avisos', [
    { header: 'Aviso', key: 'titulo', width: 50 },
    { header: 'Publicado em', key: 'data', width: 18 },
    { header: 'Destinatários', key: 'total', width: 14 },
    { header: 'Leram', key: 'lidas', width: 10 },
    { header: 'Deram ciência', key: 'ciente', width: 14 },
  ]);
  for (const a of d.comunicacao?.avisos ?? []) {
    avisos.addRow({
      titulo: a.titulo,
      data: dataBr(a.publicadoEm || null),
      total: a.total,
      lidas: a.lidas,
      ciente: a.pedeCiencia ? a.ciente : 'não pede',
    });
  }

  const presenca = aba(wb, 'Presenças', [
    { header: 'Evento', key: 'titulo', width: 50 },
    { header: 'Data', key: 'data', width: 18 },
    { header: 'Confirmaram', key: 'c', width: 14 },
    { header: 'Não vão', key: 'r', width: 12 },
  ]);
  for (const e of d.comunicacao?.eventos ?? []) {
    presenca.addRow({ titulo: e.titulo, data: dataBr(e.data), c: e.confirmados, r: e.recusados });
  }

  for (const ws of wb.worksheets) {
    ws.eachRow((row, n) => {
      if (n > 1 && n % 2 === 0) {
        row.eachCell((c) => {
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CREME } };
        });
      }
    });
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}
