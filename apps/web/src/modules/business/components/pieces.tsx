import Link from '@/components/link';
import { BUSINESS_PAGE_KIND_LABELS, benefitHeadline, type BusinessPage } from '@vl6/domain';
import { etiqueta, etiquetaAzul } from './ui';

export function Iniciais({
  nome,
  fotoUrl,
  tamanho = 48,
}: {
  nome: string;
  fotoUrl?: string | null;
  tamanho?: number;
}) {
  const letra =
    nome
      .replace(/^Ir\.?\s*/i, '')
      .trim()
      .charAt(0)
      .toUpperCase() || '?';
  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt=""
        width={tamanho}
        height={tamanho}
        className="shrink-0 rounded-full object-cover"
        style={{ width: tamanho, height: tamanho }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-[#0b1f3a] font-extrabold text-white"
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.4 }}
    >
      {letra}
    </span>
  );
}

export function LogoPagina({
  page,
  tamanho = 56,
}: {
  page: Pick<BusinessPage, 'nome' | 'logoUrl'>;
  tamanho?: number;
}) {
  if (page.logoUrl) {
    return (
      <img
        src={page.logoUrl}
        alt={`Logo de ${page.nome}`}
        className="shrink-0 rounded-2xl border border-[#e7dfca] bg-white object-contain p-1"
        style={{ width: tamanho, height: tamanho }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="font-display grid shrink-0 place-items-center rounded-2xl bg-[#efe6cf] font-bold text-[#5a4614]"
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.45 }}
    >
      {page.nome.charAt(0).toUpperCase()}
    </span>
  );
}

/** Cartão de resultado de busca. */
export function CartaoPagina({ page, irmaos }: { page: BusinessPage; irmaos: number }) {
  const beneficio = benefitHeadline(page);
  return (
    <Link
      href={`/business/${page.id}`}
      className="flex min-w-0 gap-3 rounded-3xl border border-[#e7dfca] bg-white p-4 shadow-[0_10px_30px_rgba(11,31,58,0.06)] hover:border-[#c9a44c]"
    >
      <LogoPagina page={page} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-1.5">
          <span
            className={
              page.tipo === 'orgao' || page.tipo === 'instituicao' ? etiquetaAzul : etiqueta
            }
          >
            {page.categoria ?? BUSINESS_PAGE_KIND_LABELS[page.tipo]}
          </span>
        </div>
        <p className="mt-1 break-words font-extrabold leading-snug text-[#0b1f3a]">{page.nome}</p>
        {page.linhaFornecimento && (
          <p className="mt-0.5 line-clamp-2 text-sm text-[#43536b]">{page.linhaFornecimento}</p>
        )}
        <p className="mt-1 text-xs text-[#5b6472]">
          {[page.cidade, irmaos ? `${irmaos} Irmão${irmaos > 1 ? 's' : ''}` : null]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {beneficio && (
          <p className="mt-2 inline-flex rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold text-[#f3d98b]">
            Benefício: {beneficio}
          </p>
        )}
      </div>
    </Link>
  );
}

export function whatsappHref(numero: string | null | undefined, mensagem?: string): string | null {
  if (!numero) return null;
  let digitos = numero.replace(/\D/g, '');
  if (digitos.length < 10) return null;
  if (!digitos.startsWith('55')) digitos = `55${digitos}`;
  return `https://wa.me/${digitos}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`;
}

export function instagramHref(valor: string | null | undefined): string | null {
  if (!valor) return null;
  if (/^https?:\/\//i.test(valor)) return valor;
  return `https://instagram.com/${valor.replace(/^@/, '')}`;
}

export function youtubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    const id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v');
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}
