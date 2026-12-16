import type { BlocoInstitucional } from '../lib/institutional-content';

/** Texto institucional copiado do site: títulos e parágrafos, na ordem. */
export function PublicInstitutionalText({ blocos }: { blocos: BlocoInstitucional[] }) {
  return (
    <div className="mt-8 flex flex-col gap-5 text-[17px] leading-[1.75] text-[#303132]">
      {blocos.map((bloco, index) =>
        bloco.tipo === 'titulo' ? (
          <h2
            key={index}
            className="mt-6 text-xl font-semibold uppercase tracking-[0.08em] text-[#0b1f4d] sm:text-2xl"
          >
            {bloco.texto}
          </h2>
        ) : (
          <p
            key={index}
            className={
              bloco.texto.startsWith('"') ? 'text-center text-lg italic text-[#5d5d61]' : undefined
            }
            style={
              bloco.texto.startsWith('"')
                ? { fontFamily: 'var(--font-publico-serif), "EB Garamond", serif' }
                : undefined
            }
          >
            {bloco.texto}
          </p>
        ),
      )}
    </div>
  );
}
