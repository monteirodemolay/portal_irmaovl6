'use client';

import { useActionState } from 'react';
import Link from '@/components/link';
import { decidirEloAction, type PessoaActionState } from '../actions/pessoa-actions';
import type { EloDTO } from '../lib/carregar-elos';

const VAZIO: PessoaActionState = { error: null };
const botao = 'min-h-10 rounded-full px-4 text-sm font-extrabold disabled:opacity-60';

function LinhaDoElo({ elo }: { elo: EloDTO }) {
  const [estado, enviar, enviando] = useActionState(decidirEloAction, VAZIO);
  const iniciais = elo.nome
    .replace('Ir∴ ', '')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
  return (
    <li className="grid gap-2.5 rounded-2xl border border-[#e4dcc6] bg-white p-3">
      <Link href={elo.href} className="flex min-w-0 items-center gap-3 no-underline">
        {elo.fotoUrl ? (
          <img
            src={elo.fotoUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#c9a227] bg-[#f7f1df] text-lg font-bold text-[#0b1f3a]"
          >
            {iniciais}
          </span>
        )}
        <span className="min-w-0">
          <strong className="block text-[15px] leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
            {elo.nome}
          </strong>
          <span className="block text-[13px] text-[#5b6472]">{elo.detalhe}</span>
        </span>
      </Link>
      <form action={enviar} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="personId" value={elo.personId} />
        <input type="hidden" name="outroKind" value={elo.outroKind} />
        <input type="hidden" name="outroId" value={elo.outroId} />
        {elo.situacao === 'sugerido' ? (
          <>
            <button
              name="decisao"
              value="mesma"
              disabled={enviando}
              className={`${botao} bg-[#0b1f3a] text-white`}
            >
              É a mesma pessoa
            </button>
            <button
              name="decisao"
              value="diferente"
              disabled={enviando}
              className={`${botao} border border-[#c9a227] bg-white text-[#0b1f3a]`}
            >
              Só tem o mesmo nome
            </button>
          </>
        ) : (
          <>
            <span className="text-[13px] font-bold text-[#43536b]">
              {elo.situacao === 'ligado' ? 'Mesma pessoa' : 'Homônimo, outra pessoa'}
            </span>
            <button
              name="decisao"
              value="desfazer"
              disabled={enviando}
              className="min-h-9 text-sm font-extrabold text-[#8a6a1f] underline underline-offset-4"
            >
              Desfazer
            </button>
          </>
        )}
        {estado.error ? (
          <span className="text-[13px] font-bold text-[#9b2c2c]">{estado.error}</span>
        ) : null}
      </form>
    </li>
  );
}

/** Elos de ligação: quem tem nome parecido, para alguém dizer se é a mesma pessoa. */
export function ElosCard({ elos }: { elos: EloDTO[] }) {
  if (elos.length === 0) return null;
  const ordem = { sugerido: 0, ligado: 1, descartado: 2 };
  return (
    <section className="grid min-w-0 gap-3 rounded-2xl border border-[#c9a54a] bg-[#fbf7ec] p-4">
      <div>
        <h3 className="m-0 text-base font-extrabold text-[#0b1f3a]">Elos de ligação</h3>
        <p className="m-0 mt-1 text-[13px] text-[#43536b]">
          Cadastros com nome parecido. Confira a foto e a família antes de ligar: nome igual pode
          ser de pessoas diferentes. Nada é juntado nem apagado.
        </p>
      </div>
      <ul className="m-0 grid list-none gap-2.5 p-0">
        {[...elos]
          .sort((a, b) => ordem[a.situacao] - ordem[b.situacao])
          .map((e) => (
            <LinhaDoElo key={`${e.personId}:${e.outroKind}:${e.outroId}`} elo={e} />
          ))}
      </ul>
    </section>
  );
}
