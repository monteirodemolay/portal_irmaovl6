/** Áreas sugeridas para vagas; as digitadas em "Outro" entram na lista. */
export const AREAS_VAGA = [
  'Administrativo',
  'Agronegócio',
  'Atendimento ao público',
  'Comércio e vendas',
  'Construção civil',
  'Contabilidade e finanças',
  'Educação',
  'Engenharia',
  'Indústria e produção',
  'Jurídico',
  'Logística e transporte',
  'Manutenção',
  'Marketing e comunicação',
  'Recursos humanos',
  'Saúde',
  'Segurança',
  'Serviços gerais',
  'Tecnologia da informação',
  'Turismo, hotelaria e alimentação',
] as const;

/** Junta as sugestões com as áreas já usadas em vagas, sem repetir. */
export function areasDeVaga(usadas: ReadonlyArray<string | null>): string[] {
  const chave = (v: string) =>
    v
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  const mapa = new Map<string, string>();
  for (const a of [...AREAS_VAGA, ...usadas]) {
    if (a && a.trim() && !mapa.has(chave(a))) mapa.set(chave(a), a.trim());
  }
  return [...mapa.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
