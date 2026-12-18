'use client';

import { useEffect, useState } from 'react';
import { contarAction } from '../actions/business-actions';
import { botaoSecundario } from './ui';

/** Conta "benefício mostrado" ao abrir e oferece "Usei o benefício" (opcional). */
export function BenefitActions({ pageId }: { pageId: string }) {
  const [usei, setUsei] = useState(false);
  useEffect(() => {
    void contarAction(pageId, 'beneficios');
  }, [pageId]);
  return (
    <button
      type="button"
      className={`${botaoSecundario} w-full`}
      disabled={usei}
      onClick={() => {
        setUsei(true);
        void contarAction(pageId, 'usos');
      }}
    >
      {usei ? 'Obrigado! Registrado só o total.' : 'Usei o benefício (opcional)'}
    </button>
  );
}

/** Compartilhar o cartão: usa o compartilhamento do celular quando existe. */
export function ShareCard({ titulo, texto }: { titulo: string; texto: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      <button
        type="button"
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white"
        onClick={async () => {
          try {
            if (navigator.share) {
              await navigator.share({ title: titulo, text: texto });
            } else {
              await navigator.clipboard.writeText(texto);
              setMsg('Texto copiado. Cole no WhatsApp.');
            }
          } catch {
            /* o Irmão cancelou */
          }
        }}
      >
        Compartilhar
      </button>
      <a
        className={botaoSecundario}
        href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Enviar no WhatsApp
      </a>
      <button type="button" className={botaoSecundario} onClick={() => window.print()}>
        Salvar como imagem ou PDF (imprimir)
      </button>
      {msg && <p className="text-sm font-bold text-[#2f5a2a]">{msg}</p>}
    </div>
  );
}
