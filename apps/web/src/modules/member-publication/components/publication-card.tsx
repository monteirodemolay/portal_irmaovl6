import Link from '@/components/link';
import type { PublicationCard } from '../lib/publication-view';

/** Tipografia do texto do Irmão (HTML gerado pela marcação simples). */
export const textoPublicacao =
  'min-w-0 text-[17px] leading-[1.75] text-[#24324a] [&_blockquote]:my-5 [&_blockquote]:rounded-2xl [&_blockquote]:bg-[#f7f1df] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-[26px] [&_h2]:font-bold [&_h2]:text-[#0b1f3a] [&_li]:mt-1 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6';

export function SeloEstante({
  estante,
  rotulo,
}: {
  estante: PublicationCard['estante'];
  rotulo: string;
}) {
  return (
    <span
      className={`inline-flex self-start rounded-md px-2 py-0.5 text-xs font-extrabold ${
        estante === 'maconico' ? 'bg-[#0b1f3a] text-white' : 'bg-[#efe4c4] text-[#0b1f3a]'
      }`}
    >
      {rotulo}
    </span>
  );
}

export function nomesDosAutores(c: Pick<PublicationCard, 'autores' | 'coautoresExternos'>): string {
  const nomes = [...c.autores.map((a) => `Ir∴ ${a.nome}`), ...c.coautoresExternos];
  if (nomes.length <= 1) return nomes[0] ?? '';
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** Cartão de uma publicação no Portal (estante, perfil, Início). */
export function PublicationCardView({
  card,
  mostrarAutor = true,
  extra,
}: {
  card: PublicationCard;
  mostrarAutor?: boolean;
  extra?: string;
}) {
  return (
    <Link
      href={card.href}
      className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[#e4dcc6] bg-white p-4 text-[#0b1f3a] no-underline hover:border-[#c9a54a]"
    >
      <SeloEstante estante={card.estante} rotulo={card.estanteRotulo} />
      <span className="font-display text-[22px] font-bold leading-tight">{card.titulo}</span>
      {mostrarAutor ? (
        <span className="text-sm text-[#43536b]">{nomesDosAutores(card)}</span>
      ) : null}
      <span className="text-[13px] text-[#5b6472]">
        {card.tipoRotulo}
        {card.formato === 'pdf' ? ' · PDF' : card.formato === 'link' ? ' · link externo' : ''}
      </span>
      <span className="text-xs font-extrabold text-[#8a6a1f]">{extra ?? card.publico}</span>
    </Link>
  );
}
