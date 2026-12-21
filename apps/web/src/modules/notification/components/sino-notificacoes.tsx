import Link from '@/components/link';

/** Endereço único da Central de Notificações (www e portal.vl6.com.br). */
export const CENTRAL_NOTIFICACOES_PATH = '/portal/avisos';

/**
 * Sino do topo (Central de Notificações enxuta, docs/architecture/32): só
 * um atalho com o número de não lidas. Tocar abre a Central, que marca
 * tudo como lido ao abrir. Sem painel suspenso.
 */
export function SinoNotificacoes({ naoLidas }: { naoLidas: number }) {
  const rotulo =
    naoLidas > 0
      ? `Notificações, ${naoLidas} ${naoLidas === 1 ? 'nova' : 'novas'}`
      : 'Notificações';
  return (
    <Link
      href={CENTRAL_NOTIFICACOES_PATH}
      aria-label={rotulo}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e7dfca] bg-white text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] sm:h-11 sm:w-11"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </svg>
      {naoLidas > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 grid h-[19px] min-w-[19px] place-items-center rounded-full border-2 border-[#f7f4ec] bg-[#a33b32] px-1 text-[11px] font-extrabold leading-none text-white"
        >
          {naoLidas > 99 ? '99+' : naoLidas}
        </span>
      ) : null}
    </Link>
  );
}
