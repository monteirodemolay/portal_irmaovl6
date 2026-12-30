/**
 * Datas do currículo (formações, certificados e empregos). O formulário envia
 * "AAAA-MM", que o servidor guarda como meia-noite UTC do dia 1º. Por isso a
 * leitura é sempre em UTC: com o fuso do aparelho, abrir e salvar voltava a
 * data um mês (corrigido em 30/12/2026).
 */
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "AAAA-MM", ou só "AAAA" quando o mês não é conhecido. Vazio sem data. */
export function paraMesAno(data: Date | null | undefined, semMes = false): string {
  if (!data) return '';
  const ano = String(data.getUTCFullYear());
  return semMes ? ano : `${ano}-${String(data.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Volta do formulário: a data completa e a marca de que o mês não é conhecido. */
export function deMesAno(valor: string): { data: string | null; semMes: boolean } {
  if (!valor) return { data: null, semMes: false };
  return valor.length === 4
    ? { data: `${valor}-01`, semMes: true }
    : { data: valor, semMes: false };
}

/** "mar de 2010", ou "2010" sem o mês. Aceita o valor do formulário. */
export function mesAnoPorExtenso(valor: string): string | null {
  if (!valor) return null;
  const [ano, mes] = valor.split('-');
  return mes ? `${MESES[Number(mes) - 1]} de ${ano}` : ano!;
}

export function periodoPorExtenso(
  inicio: string,
  fim: string,
  atual: boolean,
  rotuloAtual = 'em curso',
): string | null {
  const de = mesAnoPorExtenso(inicio);
  const ate = atual ? rotuloAtual : mesAnoPorExtenso(fim);
  if (de && ate) return atual ? `desde ${de}, ${ate}` : `${de} a ${ate}`;
  if (de) return `desde ${de}`;
  return atual ? rotuloAtual : ate ? `concluído em ${ate}` : null;
}

/** Em curso primeiro, depois o término mais recente, como no LinkedIn. */
export function ordenarFormacoes<
  T extends { atual: boolean; dataInicio: Date | null; dataFim: Date | null },
>(formacoes: readonly T[]): T[] {
  const peso = (f: T) =>
    f.atual ? Number.MAX_SAFE_INTEGER : (f.dataFim ?? f.dataInicio)?.getTime() ?? -Infinity;
  return [...formacoes].sort((a, b) => {
    const [pa, pb] = [peso(a), peso(b)];
    return pa === pb ? 0 : pb - pa;
  });
}
