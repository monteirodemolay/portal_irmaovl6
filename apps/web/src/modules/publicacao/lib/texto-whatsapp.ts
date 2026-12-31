/** Texto pronto para o grupo, no modelo que a Loja já usa. */
export interface DadosDoWhatsApp {
  titulo: string;
  /** ISO. */
  data: string;
  local: string;
  relato: string;
  destaques: string | null;
  /** Endereço da notícia; vazio enquanto não houver notícia escolhida. */
  slug: string | null;
  /** A notícia também sai no Site da Loja. */
  noSite: boolean;
  gestao: string | null;
}

const ASSINATURA = '*A∴R∴B∴G∴B∴L∴S∴ Verdadeira Luz nº 6*';
/** Lema da Gestão; as próximas entram aqui. */
const LEMAS: Record<string, string> = {
  '2026/2027': 'Fortalecendo Laços, Construindo o Futuro',
};

export function linhaDaGestao(nome: string | null): string | null {
  const anos = /(\d{4})\s*[/-]\s*(\d{2,4})/.exec(nome ?? '');
  if (!anos) return nome?.trim() || null;
  const periodo = `${anos[1]}/${anos[2]!.length === 2 ? `20${anos[2]}` : anos[2]}`;
  const lema = LEMAS[periodo];
  return `Gestão ${periodo}${lema ? `: ${lema}` : ''}`;
}

export function textoDoWhatsApp(dados: DadosDoWhatsApp): string {
  const quando = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(dados.data));
  const destaques = dados.destaques?.trim();
  const partes = [
    [`🔺 *${dados.titulo}* 🔺`, `🗓️ ${quando}`, dados.local.trim() && `📍 ${dados.local.trim()}`]
      .filter(Boolean)
      .join('\n'),
    dados.relato.trim() || 'Em breve, mais informações.',
    destaques && `✨ ${destaques}`,
    dados.slug &&
      dados.noSite &&
      `📸 Confira no Portal do Irmão e no Site da Loja:\nhttps://www.vl6.com.br/noticias/${dados.slug}`,
    dados.slug && !dados.noSite && '📸 Confira nas Notícias do Portal do Irmão.',
    'Tríplice e fraternal abraço.',
    [ASSINATURA, linhaDaGestao(dados.gestao)].filter(Boolean).join('\n'),
  ];
  return partes.filter(Boolean).join('\n\n');
}
