import type { Announcement, ArchiveItem, DestinosDoAcontecimento, Event, News } from '@vl6/domain';

/** Regras puras de "Onde sai": usadas na tela, na publicação e no agendamento. */

export const NENHUM_DESTINO: DestinosDoAcontecimento = {
  agenda: false,
  noticia: false,
  site: false,
  acervo: false,
  aviso: false,
  notificarIrmaos: false,
};

/** Entre vários vinculados, vale o que já está no ar; sem nenhum, o mais recente. */
export function principal<
  T extends { publicado: boolean; deletedAt: Date | null; updatedAt: Date },
>(itens: T[]): T | null {
  const vivos = itens
    .filter((item) => !item.deletedAt)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  return vivos.find((item) => item.publicado) ?? vivos[0] ?? null;
}

/** Itens do Acervo que a Gestão enxerga; o contêiner técnico das notícias fica de fora. */
export function itensDoAcervo<T extends Pick<ArchiveItem, 'deletedAt' | 'origemNewsId'>>(
  itens: T[],
): T[] {
  return itens.filter((item) => !item.deletedAt && !item.origemNewsId);
}

export function acervoPublicado(itens: ArchiveItem[]): boolean {
  return itensDoAcervo(itens).some((item) => item.publicacaoStatus === 'publicado');
}

/** Onde o acontecimento está saindo neste momento. */
export function destinosNoAr(dados: {
  event: Event;
  news: News | null;
  aviso: Announcement | null;
  acervo: ArchiveItem[];
}): DestinosDoAcontecimento {
  const { event, news, aviso, acervo } = dados;
  return {
    agenda: !event.rascunho && event.exibirNaAgenda !== false,
    noticia: Boolean(news?.publicado),
    site: Boolean(news?.publicado && !news.foraDoSite),
    acervo: acervoPublicado(acervo),
    aviso: Boolean(aviso?.publicado),
    notificarIrmaos: false,
  };
}

/** Combinações sem sentido viram a escolha mais segura. */
export function normalizarDestinos(destinos: DestinosDoAcontecimento): DestinosDoAcontecimento {
  return {
    agenda: destinos.agenda === true,
    noticia: destinos.noticia === true,
    site: destinos.noticia === true && destinos.site === true,
    acervo: destinos.acervo === true,
    aviso: destinos.aviso === true,
    notificarIrmaos: destinos.aviso === true && destinos.notificarIrmaos === true,
  };
}

/** Sem nenhum lugar escolhido, o acontecimento volta a ser rascunho. */
export function ficaEmRascunho(destinos: DestinosDoAcontecimento): boolean {
  return !destinos.agenda && !destinos.noticia && !destinos.acervo && !destinos.aviso;
}

const NOMES: Array<[keyof DestinosDoAcontecimento, string]> = [
  ['agenda', 'na Agenda'],
  ['noticia', 'nas Notícias do Portal'],
  ['site', 'no Site da Loja'],
  ['acervo', 'no Acervo e na Galeria'],
  ['aviso', 'nos avisos aos Irmãos'],
];

/** Frase para a pessoa conferir: "Sai na Agenda, nas Notícias do Portal e no Site da Loja." */
export function fraseDosDestinos(destinos: DestinosDoAcontecimento): string {
  const nomes = NOMES.filter(([chave]) => destinos[chave]).map(([, nome]) => nome);
  if (nomes.length === 0) return 'Não sai em lugar nenhum: fica como rascunho, só para a Gestão.';
  const lista =
    nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
  return `Sai ${lista}. ${
    destinos.notificarIrmaos ? 'Os Irmãos recebem uma notificação.' : 'Ninguém recebe notificação.'
  }`;
}
