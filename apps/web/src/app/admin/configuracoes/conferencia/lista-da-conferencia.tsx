'use client';

import { useActionState, useState } from 'react';
import { DADO_EMPRESA } from '@vl6/domain';
import { EmptyState, cn } from '@vl6/ui';
import Link from '@/components/link';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { ligarCunhadasAction, unirDadosAction } from './actions';
import { ASSUNTOS, type Assunto, type Linha, type Resultado } from './comparar';

const RESULTADOS: { chave: Resultado; rotulo: string; explica: string }[] = [
  {
    chave: 'decidir',
    rotulo: 'Para decidir',
    explica: 'Os dois registros discordam. A Administração vai escolher qual vale.',
  },
  {
    chave: 'unir',
    rotulo: 'A unir',
    explica: 'O dado só existe no registro antigo e vai passar para o registro único.',
  },
  { chave: 'igual', rotulo: 'Iguais', explica: 'Os dois registros dizem o mesmo.' },
];

const botao = (ativo: boolean) =>
  cn(
    'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-extrabold',
    ativo
      ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
      : 'border-[#d8c98f] bg-white text-[#0b1f3a] hover:bg-[#f7f1df]',
  );

/** O Irmão pode ter dois trabalhos: a empresa do cadastro se acrescenta, não substitui. */
function rotuloDaEscolha(linha: Linha, lado: number): string {
  if (linha.uniao?.dado === DADO_EMPRESA) {
    return lado === 0 ? 'Manter só a do perfil' : 'Acrescentar a do cadastro';
  }
  return `Usar: ${linha.lados[lado]!.onde.toLowerCase()}`;
}

export function ListaDaConferencia({ linhas }: { linhas: Linha[] }) {
  const [resultado, setResultado] = useState<Resultado>('decidir');
  const [assunto, setAssunto] = useState<Assunto | 'todos'>('todos');
  const doAssunto = linhas.filter((l) => assunto === 'todos' || l.assunto === assunto);
  const visiveis = doAssunto.filter((l) => l.resultado === resultado);
  const [estado, ligar, ligando] = useActionState(ligarCunhadasAction, { erro: null });
  const [estadoDaUniao, unir, unindo] = useActionState(unirDadosAction, { erro: null });
  const paraUnir = doAssunto.filter(
    (l) => l.uniao && !l.uniao.invalido && l.resultado !== 'decidir',
  );
  const paraLigar = visiveis.filter((l) => l.ligacao);
  const atual = RESULTADOS.find((r) => r.chave === resultado)!;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div role="group" aria-label="Assunto" className="flex flex-wrap gap-2">
        {[{ chave: 'todos' as const, rotulo: 'Todos os assuntos' }, ...ASSUNTOS].map((a) => (
          <button
            key={a.chave}
            type="button"
            aria-pressed={assunto === a.chave}
            onClick={() => setAssunto(a.chave)}
            className={botao(assunto === a.chave)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Resultado" className="grid grid-cols-3 gap-2 sm:gap-3">
        {RESULTADOS.map((r) => (
          <button
            key={r.chave}
            type="button"
            aria-pressed={resultado === r.chave}
            onClick={() => setResultado(r.chave)}
            className={cn(
              'min-w-0 rounded-2xl border p-3 text-left sm:p-4',
              resultado === r.chave
                ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                : 'border-[#e7dfca] bg-white text-[#0b1f3a] hover:bg-[#fbf7ec]',
            )}
          >
            <span className="font-display block text-3xl font-bold leading-none">
              {doAssunto.filter((l) => l.resultado === r.chave).length}
            </span>
            <span className="mt-1 block text-sm font-extrabold">{r.rotulo}</span>
          </button>
        ))}
      </div>

      <p className={ui.texto} aria-live="polite">
        {atual.explica}
      </p>

      <p role="status" className="text-sm font-extrabold text-[#0b1f3a] empty:hidden">
        {estado.ligadas
          ? `${estado.ligadas} ${estado.ligadas === 1 ? 'cunhada ligada' : 'cunhadas ligadas'} ao Irmão.`
          : null}
        {estado.erro}
      </p>

      <p role="status" className={cn(ui.texto, 'm-0 empty:hidden')}>
        {[estadoDaUniao.aviso, estadoDaUniao.erro].filter(Boolean).join(' ')}
      </p>

      {paraUnir.length > 0 && resultado !== 'decidir' && (
        <form action={unir} className={cn(ui.cartao, 'grid gap-3')}>
          <p className={ui.texto}>
            {paraUnir.length === 1
              ? 'Um dado pode passar'
              : `${paraUnir.length} dados podem passar`}{' '}
            para o registro único. Primeiro o Portal faz e confere a cópia de segurança completa, o
            que pode levar alguns minutos. Mantenha esta tela aberta. Nada é apagado, e o que
            discorda fica para decidir.
          </p>
          <button type="submit" disabled={unindo} className={ui.primario}>
            {unindo ? 'Copiando e unindo, aguarde...' : 'Copiar e unir'}
          </button>
        </form>
      )}

      {paraLigar.length > 0 && (
        <form action={ligar} className={cn(ui.cartao, 'grid gap-3')}>
          {paraLigar.map((l) => (
            <input key={l.id} type="hidden" name="linha" value={l.id} />
          ))}
          <p className={ui.texto}>
            {paraLigar.length === 1
              ? 'Uma cunhada está com o mesmo nome no cadastro do Irmão e na Fraternidade.'
              : `${paraLigar.length} cunhadas estão com o mesmo nome no cadastro do Irmão e na Fraternidade.`}{' '}
            Ligar não muda nome, cargo nem situação.
          </p>
          <button type="submit" disabled={ligando} className={ui.primario}>
            {ligando
              ? 'Ligando...'
              : paraLigar.length === 1
                ? 'É a mesma pessoa, ligar'
                : `São as mesmas pessoas, ligar as ${paraLigar.length}`}
          </button>
        </form>
      )}

      {visiveis.length === 0 ? (
        <EmptyState title="Nada aqui" description="Nenhum dado neste recorte." />
      ) : (
        <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 lg:grid-cols-2">
          {visiveis.map((linha) => (
            <li key={linha.id} className={ui.link}>
              <span className={ui.linkTitulo}>{linha.titulo}</span>
              <span className={ui.linkTexto}>{linha.dado}</span>
              <dl className="m-0 mt-3 grid gap-2 empty:hidden">
                {linha.lados.map((lado) => (
                  <div key={lado.onde} className="rounded-xl border border-[#e7dfca] px-3 py-2">
                    <dt className="text-xs font-extrabold text-[#8a6d12]">{lado.onde}</dt>
                    <dd className="m-0 line-clamp-4 text-[15px] text-[#0b1f3a] [overflow-wrap:anywhere]">
                      {lado.valor}
                    </dd>
                  </div>
                ))}
              </dl>
              {linha.ligacao && paraLigar.length > 1 && (
                <form action={ligar} className="mt-3">
                  <input type="hidden" name="linha" value={linha.id} />
                  <button type="submit" disabled={ligando} className={ui.secundario}>
                    Ligar só esta
                  </button>
                </form>
              )}
              {linha.uniao && linha.resultado === 'decidir' && (
                <form action={unir} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="linha" value={linha.id} />
                  {(['atual', 'antigo'] as const).map((lado, i) =>
                    lado === 'antigo' && linha.uniao!.invalido ? null : (
                      <button
                        key={lado}
                        type="submit"
                        name="escolha"
                        value={lado}
                        disabled={unindo}
                        className={ui.secundario}
                      >
                        {unindo ? 'Gravando...' : rotuloDaEscolha(linha, i)}
                      </button>
                    ),
                  )}
                </form>
              )}
              {linha.href && (
                <Link
                  href={linha.href}
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-extrabold text-[#0b1f3a] underline"
                >
                  {linha.assunto === 'acervo' ? 'Abrir a tela' : 'Abrir a ficha'}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
