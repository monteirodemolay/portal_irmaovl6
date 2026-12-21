import type { ResolvedArchiveItem } from '@/modules/archive/lib/resolve-archive-item';
import { formatarData } from '../../etapa2-ui';
import { CapaOuMarca } from '../memoria-ui';

// Cartão de item do Acervo dentro de Coleções e Exposições (fase 4,
// 21/12/2026). O item já vem resolvido com as regras de acesso da sessão.
export function ItemDoAcervo({ item }: { item: ResolvedArchiveItem }) {
  return (
    <a
      href={item.viewHref}
      className="grid min-w-0 content-start gap-2 rounded-2xl border border-[#e7dfca] bg-white p-2 hover:border-[#c9a54a]"
    >
      <CapaOuMarca src={item.thumbnailUrl} rotulo={item.kindLabel} />
      <span className="px-2 text-[11px] font-extrabold uppercase tracking-wide text-[#8a6d12]">
        {item.kindLabel}
      </span>
      <span className="px-2 font-extrabold leading-snug text-[#0b1f3a]">{item.titulo}</span>
      {item.dataReferencia ? (
        <span className="px-2 pb-2 text-sm text-[#43536b]">
          {formatarData(item.dataReferencia)}
        </span>
      ) : null}
    </a>
  );
}
