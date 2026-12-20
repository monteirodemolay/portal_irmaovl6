'use client';

import { useActionState, useState } from 'react';
import type {
  FamilyLinkActionState,
  PublicBiographyActionState,
} from '../actions/public-biography-actions';

export interface FamilySubmissionItem {
  id: string;
  situacao: 'aguardando' | 'enviado' | 'aprovado' | 'recusado' | 'cancelado';
  criadoEm: string;
  expiraEm: string;
  expirado: boolean;
  autorNome: string | null;
  parentesco: string | null;
  texto: string | null;
  frase: string | null;
  nomesFamiliares: string | null;
  mostrarNomes: boolean;
}

const ROTULO: Record<FamilySubmissionItem['situacao'], string> = {
  aguardando: 'Aguardando a família',
  enviado: 'Enviado, aguardando aprovação',
  aprovado: 'Aprovado e publicado',
  recusado: 'Recusado',
  cancelado: 'Cancelado',
};

const botao =
  'inline-flex min-h-11 items-center justify-center rounded-2xl border border-[#e7dfca] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] hover:border-[#c9a24a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';
const primario =
  'inline-flex min-h-11 items-center justify-center rounded-2xl bg-[#0b1f3a] px-4 text-sm font-extrabold text-white hover:bg-[#12294d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';

function Decisao({
  action,
  label,
  estilo,
}: {
  action: (state: PublicBiographyActionState) => Promise<PublicBiographyActionState>;
  label: string;
  estilo: string;
}) {
  const [state, formAction, pending] = useActionState<PublicBiographyActionState>(action, {
    error: null,
  });
  return (
    <form action={formAction} className="inline-flex flex-col">
      <button type="submit" className={estilo} disabled={pending}>
        {pending ? 'Salvando…' : label}
      </button>
      {state.error ? (
        <span className="mt-1 text-xs font-bold text-red-700">{state.error}</span>
      ) : null}
      {state.success ? (
        <span className="mt-1 text-xs font-bold text-[#2f6b3a]">{state.success}</span>
      ) : null}
    </form>
  );
}

/**
 * Link individual da família (resposta 6 de Luís, 20/12/2026): a
 * Administração gera, manda pelo WhatsApp, a família escreve sem criar
 * conta e o texto só aparece depois de aprovado.
 */
export function FamilyLinksPanel({
  memberNome,
  submissions,
  createLink,
  review,
}: {
  memberNome: string;
  submissions: FamilySubmissionItem[];
  createLink: (state: FamilyLinkActionState) => Promise<FamilyLinkActionState>;
  review: Record<
    string,
    Partial<
      Record<
        'aprovar' | 'recusar' | 'cancelar',
        (state: PublicBiographyActionState) => Promise<PublicBiographyActionState>
      >
    >
  >;
}) {
  const [linkState, gerar, gerando] = useActionState<FamilyLinkActionState>(createLink, {
    error: null,
  });
  const [copiado, setCopiado] = useState(false);
  const mensagem = linkState.url
    ? `Olá! A Loja Verdadeira Luz nº 06 está guardando a memória dos seus Ex-Veneráveis. Por este link a família pode escrever sobre o Irmão ${memberNome}, sem precisar criar conta: ${linkState.url}`
    : '';

  return (
    <div className="grid min-w-0 gap-4 rounded-3xl border border-[#e7dfca] bg-white p-5 sm:p-6">
      <div>
        <h3 className="font-display m-0 text-xl font-bold text-[#0b1f3a]">Link para a família</h3>
        <p className="m-0 mt-1 text-sm leading-relaxed text-[#5b687d]">
          O link vale 30 dias. O texto enviado só aparece no site depois que a Administração ou o
          Venerável aprovar.
        </p>
      </div>
      <form action={gerar}>
        <button type="submit" className={primario} disabled={gerando}>
          {gerando ? 'Gerando…' : 'Gerar link para a família'}
        </button>
      </form>
      {linkState.error ? (
        <p className="m-0 text-sm font-bold text-red-700">{linkState.error}</p>
      ) : null}
      {linkState.url ? (
        <div className="grid gap-2 rounded-2xl bg-[#fbf7ec] p-4">
          <p className="m-0 text-sm font-bold text-[#0b1f3a]">
            Link pronto. Ele aparece só agora: copie antes de sair desta tela.
          </p>
          <code className="block rounded-xl bg-white p-3 text-xs [overflow-wrap:anywhere]">
            {linkState.url}
          </code>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={botao}
              onClick={() => {
                navigator.clipboard
                  .writeText(linkState.url!)
                  .then(() => setCopiado(true))
                  .catch(() => setCopiado(false));
              }}
            >
              {copiado ? 'Link copiado' : 'Copiar link'}
            </button>
            <a
              className={botao}
              href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
              target="_blank"
              rel="noreferrer"
            >
              Mandar pelo WhatsApp
            </a>
          </div>
        </div>
      ) : null}
      {submissions.length > 0 ? (
        <ul className="m-0 grid list-none gap-3 p-0">
          {submissions.map((item) => {
            const acoes = review[item.id] ?? {};
            return (
              <li key={item.id} className="rounded-2xl border border-[#efe7d3] p-4">
                <p className="m-0 text-sm font-extrabold text-[#0b1f3a]">
                  {item.expirado && item.situacao === 'aguardando'
                    ? 'Link vencido'
                    : ROTULO[item.situacao]}
                </p>
                <p className="m-0 text-xs text-[#6b7487]">
                  Gerado em {item.criadoEm}. Vale até {item.expiraEm}.
                </p>
                {item.texto ? (
                  <div className="mt-3 text-sm text-[#2b3a52]">
                    <p className="m-0 font-bold">
                      {item.autorNome}
                      {item.parentesco ? `, ${item.parentesco}` : ''}
                    </p>
                    <p className="m-0 mt-1 whitespace-pre-line">{item.texto}</p>
                    {item.frase ? <p className="m-0 mt-2 italic">“{item.frase}”</p> : null}
                    {item.nomesFamiliares ? (
                      <p className="m-0 mt-2 text-xs">
                        Familiares: {item.nomesFamiliares}{' '}
                        {item.mostrarNomes ? '(aceitou mostrar no site)' : '(não mostrar no site)'}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {acoes.aprovar ? (
                    <Decisao action={acoes.aprovar} label="Aprovar e publicar" estilo={primario} />
                  ) : null}
                  {acoes.recusar ? (
                    <Decisao action={acoes.recusar} label="Recusar" estilo={botao} />
                  ) : null}
                  {acoes.cancelar ? (
                    <Decisao action={acoes.cancelar} label="Cancelar o link" estilo={botao} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
