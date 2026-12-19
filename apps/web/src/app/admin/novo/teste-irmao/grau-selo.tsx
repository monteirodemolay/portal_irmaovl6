import { seloDoGrau } from '@/lib/membership/graus-filosoficos';

/**
 * Ícone do grau ao lado dos dizeres do perfil, com o nome do grau embaixo.
 * O grau filosófico só chega aqui quando o Irmão autorizou mostrar.
 */
export function GrauSelo({
  grau,
  grauFilosofico,
  tema = 'claro',
}: {
  grau: string;
  grauFilosofico: number | null;
  tema?: 'claro' | 'escuro';
}) {
  const selo = seloDoGrau(grau, grauFilosofico);
  return (
    <figure className="m-0 flex w-[88px] shrink-0 flex-col items-center gap-1 text-center sm:w-[112px]">
      <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-[#c9a227] bg-[#fffdf7] p-1.5 shadow-[0_6px_16px_rgba(11,31,58,0.18)] sm:h-[96px] sm:w-[96px] sm:p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={selo.icone}
          alt={`Ícone do grau: ${selo.nome}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </span>
      <figcaption
        className={`text-xs font-extrabold leading-tight [overflow-wrap:anywhere] sm:text-[13px] ${
          tema === 'escuro' ? 'text-[#f3d98b]' : 'text-[#0b1f3a]'
        }`}
      >
        {selo.nome}
      </figcaption>
    </figure>
  );
}
