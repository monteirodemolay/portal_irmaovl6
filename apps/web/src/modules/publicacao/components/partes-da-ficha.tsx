'use client';

import type { MouseEvent, ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { gestaoUi as ui } from '@/components/gestao-ui';

export const PARTES = ['dados', 'relato', 'fotos', 'onde-sai', 'conferir'] as const;
export type ParteDaFicha = (typeof PARTES)[number];

const NOMES: Record<ParteDaFicha, string> = {
  dados: 'Dados',
  relato: 'Contar como foi',
  fotos: 'Fotos e arquivos',
  'onde-sai': 'Onde sai',
  conferir: 'Conferir',
};

/** Parte aberta no celular; `null` mostra a ficha com os blocos. */
export function useParte(): ParteDaFicha | null {
  const parte = useSearchParams().get('parte');
  return PARTES.find((item) => item === parte) ?? null;
}

/**
 * Troca de parte sem recarregar a tela: o endereço muda (voltar funciona),
 * mas o que a pessoa escolheu ou escreveu continua onde estava.
 */
export function irParaParte(parte: ParteDaFicha | null) {
  window.history.pushState(null, '', parte ? `?parte=${parte}` : window.location.pathname);
  // A parte aparece no próximo desenho da tela; só então dá para rolar até ela.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const largo = window.matchMedia('(min-width: 1024px)').matches;
      if (largo && parte) document.getElementById(parte)?.scrollIntoView({ behavior: 'smooth' });
      else window.scrollTo({ top: 0 });
    }),
  );
}

export function LinkDaParte({
  parte,
  className,
  children,
}: {
  parte: ParteDaFicha | null;
  className?: string;
  children: ReactNode;
}) {
  function abrir(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    irParaParte(parte);
  }
  return (
    <a href={parte ? `?parte=${parte}` : '?'} onClick={abrir} className={className}>
      {children}
    </a>
  );
}

/** No celular, uma parte de cada vez; no computador, todas na mesma tela. */
export function Parte({ nome, children }: { nome: ParteDaFicha; children: ReactNode }) {
  const aberta = useParte() === nome;
  return (
    <div id={nome} className={`min-w-0 scroll-mt-24 ${aberta ? '' : 'hidden lg:block'}`}>
      <LinkDaParte
        parte={null}
        className="mb-3 inline-flex min-h-9 items-center text-sm font-bold text-[#7d6210] lg:hidden"
      >
        ‹ Voltar à ficha
      </LinkDaParte>
      {children}
    </div>
  );
}

/** Só aparece na abertura da ficha no celular, e sempre no computador. */
export function AberturaDaFicha({ children }: { children: ReactNode }) {
  return <div className={useParte() ? 'hidden lg:block' : ''}>{children}</div>;
}

export interface BlocoDaFicha {
  parte: ParteDaFicha;
  texto: string;
  acao: string;
  feito: boolean;
}

/** Os blocos da ficha no celular, com o que já está pronto marcado. */
export function BlocosDaFicha({ blocos }: { blocos: BlocoDaFicha[] }) {
  return (
    <div className={useParte() ? 'hidden' : 'lg:hidden'}>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {blocos.map((bloco, indice) => (
          <li key={bloco.parte}>
            <LinkDaParte parte={bloco.parte} className={`${ui.link} flex items-start gap-3`}>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-extrabold ${
                  bloco.feito ? 'bg-[#1d5a33] text-white' : 'bg-[#f3ead0] text-[#665008]'
                }`}
              >
                {bloco.feito ? (
                  <>
                    <span aria-hidden="true">✓</span>
                    <span className="sr-only">Pronto</span>
                  </>
                ) : (
                  indice + 1
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={ui.linkTitulo}>{NOMES[bloco.parte]}</span>
                <span className={ui.linkTexto}>{bloco.texto}</span>
              </span>
              <span className="shrink-0 pt-1 text-sm font-extrabold text-[#7d6210]">
                {bloco.acao}
              </span>
            </LinkDaParte>
          </li>
        ))}
      </ol>
      <LinkDaParte parte="conferir" className={`${ui.primario} mt-4 w-full`}>
        Conferir e publicar
      </LinkDaParte>
    </div>
  );
}
