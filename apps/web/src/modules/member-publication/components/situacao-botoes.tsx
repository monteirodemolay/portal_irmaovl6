'use client';

import { useActionState } from 'react';
import {
  decidePublicationSiteAction,
  setPublicationSituationAction,
  type PublicationActionState,
} from '../actions/publication-actions';

const botao =
  'min-h-11 rounded-full border border-[#c9a54a] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] disabled:opacity-60';

/** Encerrar (tirar do ar), reabrir e excluir rascunho. */
export function SituacaoBotoes({
  id,
  situacao,
  podeExcluir,
}: {
  id: string;
  situacao: 'rascunho' | 'publicado' | 'encerrado';
  podeExcluir: boolean;
}) {
  const [estado, acao, pendente] = useActionState<PublicationActionState, FormData>(
    setPublicationSituationAction,
    { error: null },
  );
  return (
    <form action={acao} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap gap-2">
        {situacao === 'publicado' ? (
          <button type="submit" name="acao" value="encerrar" disabled={pendente} className={botao}>
            Tirar do ar
          </button>
        ) : null}
        {situacao === 'encerrado' ? (
          <button type="submit" name="acao" value="reabrir" disabled={pendente} className={botao}>
            Publicar de novo
          </button>
        ) : null}
        {podeExcluir ? (
          <button
            type="submit"
            name="acao"
            value="excluir"
            disabled={pendente}
            className={botao}
            onClick={(e) => {
              if (!window.confirm('Excluir esta publicação? Ela sai do Portal e do site.'))
                e.preventDefault();
            }}
          >
            Excluir
          </button>
        ) : null}
      </div>
      {estado.error ? (
        <p role="alert" className="m-0 text-sm font-bold text-[#9b2c2c]">
          {estado.error}
        </p>
      ) : null}
    </form>
  );
}

/** Aprovar ou devolver o pedido de site (fila da Gestão). */
export function DecisaoSite({ id }: { id: string }) {
  const [estado, acao, pendente] = useActionState<PublicationActionState, FormData>(
    decidePublicationSiteAction,
    { error: null },
  );
  return (
    <form action={acao} className="flex min-w-0 flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1 text-sm font-bold text-[#0b1f3a]">
        Motivo para o autor (só ao devolver)
        <textarea
          name="motivo"
          rows={2}
          maxLength={600}
          className="min-w-0 rounded-xl border border-[#e4dcc6] p-3 text-[15px] font-normal"
          placeholder="Ex.: um trecho é reservado; sugiro manter só no Portal."
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decisao"
          value="aprovar"
          disabled={pendente}
          className="min-h-11 rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white disabled:opacity-60"
        >
          Aprovar para o site
        </button>
        <button type="submit" name="decisao" value="devolver" disabled={pendente} className={botao}>
          Devolver ao autor
        </button>
      </div>
      {estado.error ? (
        <p role="alert" className="m-0 text-sm font-bold text-[#9b2c2c]">
          {estado.error}
        </p>
      ) : null}
    </form>
  );
}
