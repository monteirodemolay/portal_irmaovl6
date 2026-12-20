/**
 * Lê um cache que guarda a hora da próxima Palavra agendada. Se essa hora
 * já passou, lê de novo com a hora como marca (outra entrada do cache):
 * a leitura nova publica a Palavra vencida antes de listar, e a entrada
 * nova passa a valer para todos até a próxima agendada. Sem Palavra
 * agendada, fica na entrada de sempre. Até 3 voltas, para nunca girar.
 */
export async function comPalavrasEmDia<T extends { proximaAgendada: string | null }>(
  ler: (marca: string) => Promise<T>,
  agora: number = Date.now(),
): Promise<T> {
  let lote = await ler('base');
  for (let volta = 0; volta < 3; volta += 1) {
    const proxima = lote.proximaAgendada ? new Date(lote.proximaAgendada).getTime() : null;
    if (proxima === null || Number.isNaN(proxima) || proxima > agora) break;
    lote = await ler(lote.proximaAgendada as string);
  }
  return lote;
}
