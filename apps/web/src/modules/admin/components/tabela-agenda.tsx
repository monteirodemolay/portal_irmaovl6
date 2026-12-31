import Link from '@/components/link';
import type { LinhaSessao } from '@/modules/membership/lib/acompanhamentos';
import { AjudaBotao } from './ajuda-botao';
import { gestaoUi as ui } from '@/components/gestao-ui';

const data = (d: Date) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);

function Tabela({ linhas, acao }: { linhas: LinhaSessao[]; acao: string }) {
  if (linhas.length === 0) return <p className={`${ui.texto} mt-3`}>Nada por aqui.</p>;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="vl6-tabela w-full min-w-[560px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#e7ddc4] text-xs uppercase tracking-wide text-[#5b687d]">
            <th className="py-2 pr-3">Quando</th>
            <th className="py-2 pr-3">Tipo</th>
            <th className="py-2 pr-3">Título</th>
            <th className="py-2 pr-3">Situação</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id} className="border-b border-[#f0e8d4]">
              <td data-rotulo="Quando" className="whitespace-nowrap py-2 pr-3">
                {data(l.quando)}
              </td>
              <td data-rotulo="Tipo" className="py-2 pr-3">
                {l.tipo}
              </td>
              <td data-rotulo="Título" className="py-2 pr-3 font-semibold text-[#0b1f3a]">
                {l.titulo}
              </td>
              <td data-rotulo="Situação" className="py-2 pr-3">
                <span
                  className={
                    l.atrasado
                      ? 'rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900'
                      : 'rounded-full bg-[#f7f1df] px-2 py-0.5 text-xs font-semibold text-[#5a4310]'
                  }
                >
                  {l.situacao}
                </span>
              </td>
              <td className="py-2 text-right">
                <Link href={l.href} className="font-semibold underline">
                  {acao}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Próximas sessões e eventos e os que já passaram, em tabela. */
export function TabelaAgenda({
  proximas,
  passadas,
}: {
  proximas: LinhaSessao[];
  passadas: LinhaSessao[];
}) {
  return (
    <>
      <section className={ui.cartao} aria-labelledby="vem-ai">
        <div className="flex items-start justify-between gap-3">
          <h2 id="vem-ai" className={ui.subtitulo}>
            Vem aí
          </h2>
          <AjudaBotao titulo="Vem aí">
            Sessões e eventos agendados. &quot;Divulgada&quot; quer dizer que já tem aviso ou
            notícia ligados a ela. Abra para divulgar ou ajustar.
          </AjudaBotao>
        </div>
        <Tabela linhas={proximas} acao="Abrir" />
      </section>
      <section className={ui.cartao} aria-labelledby="ja-passou">
        <div className="flex items-start justify-between gap-3">
          <h2 id="ja-passou" className={ui.subtitulo}>
            Já passou
          </h2>
          <AjudaBotao titulo="Já passou">
            Sessão sem conteúdo se encerra sozinha. Evento sem notícia aparece como aguardando
            conteúdo. Para lançar algo depois, como uma notícia ou fotos, toque em &quot;Lançar
            conteúdo&quot;.
          </AjudaBotao>
        </div>
        <Tabela linhas={passadas} acao="Lançar conteúdo" />
      </section>
    </>
  );
}
