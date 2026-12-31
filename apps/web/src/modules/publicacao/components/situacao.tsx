import { PUBLICATION_STATE_LABEL } from '@/modules/admin/lib/publication-status';

/** Etiqueta única da situação: Rascunho ou Publicado. */
export function Situacao({ rascunho }: { rascunho: boolean }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${
        rascunho ? 'bg-[#f3ead0] text-[#665008]' : 'bg-[#e2f0e5] text-[#1d5a33]'
      }`}
    >
      {PUBLICATION_STATE_LABEL[rascunho ? 'rascunho' : 'publicado']}
    </span>
  );
}
