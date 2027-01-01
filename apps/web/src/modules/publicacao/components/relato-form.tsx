'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { News } from '@vl6/domain';
import { gestaoUi as ui } from '@/components/gestao-ui';
import {
  createWorkspaceNewsAction,
  updateWorkspaceNewsAction,
} from '@/modules/content/actions/content-actions';
import {
  PerguntaBiografia,
  type IrmaoComPagina,
} from '@/modules/public-biography/components/pergunta-biografia';
import { lerRelato, montarRelato } from '../lib/relato';
import { irParaParte } from './partes-da-ficha';

const ROTULO = 'flex min-w-0 flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]';
const AREA = `${ui.campo} py-3 leading-relaxed`;

function diaParaCampo(data: Date | null | undefined): string {
  if (!data) return '';
  // Datas escolhidas em formulários antigos foram guardadas à meia-noite UTC.
  if (data.getTime() % 86_400_000 === 0) return data.toISOString().slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(data);
}

/**
 * "Contar como foi": um relato só, em texto comum. Ele é a notícia do
 * acontecimento e alimenta o texto do WhatsApp. Salvar nunca publica.
 */
export function RelatoForm({
  eventId,
  tituloDoAcontecimento,
  news,
  irmaosComPagina,
}: {
  eventId: string;
  tituloDoAcontecimento: string;
  news?: News;
  irmaosComPagina: IrmaoComPagina[];
}) {
  const id = useId();
  const router = useRouter();
  const relato = lerRelato(news?.conteudoHtml ?? '');
  const paraOSite = lerRelato(news?.conteudoPublicoHtml ?? '');
  const [mudou, setMudou] = useState(false);
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null);
  const [salvando, iniciar] = useTransition();

  useEffect(() => {
    if (!mudou) return;
    const avisar = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [mudou]);

  function salvar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    const texto = String(dados.get('relato') ?? '');
    const publico = String(dados.get('relatoSite') ?? '');
    if (!texto.trim()) {
      setMensagem({ texto: 'Escreva o relato antes de salvar.', erro: true });
      return;
    }
    dados.set('conteudoHtml', montarRelato(texto, relato.galeria, relato.formatado));
    dados.set(
      'conteudoPublicoHtml',
      publico.trim() ? montarRelato(publico, paraOSite.galeria, paraOSite.formatado) : '',
    );
    dados.set('imagemCapaUrl', news?.imagemCapaUrl ?? '');
    // Só troca a data quando alguém escolheu outra, para não perder a hora da publicação.
    const dia = String(dados.get('dataPublicacao') ?? '');
    const guardada = news?.dataPublicacao;
    dados.set(
      'dataPublicacao',
      guardada && dia === diaParaCampo(guardada)
        ? guardada.toISOString()
        : dia && `${dia}T12:00:00-03:00`,
    );
    if (!String(dados.get('titulo') ?? '').trim()) dados.set('titulo', tituloDoAcontecimento);
    iniciar(async () => {
      const vazio = { error: null };
      const resultado = await (
        news
          ? updateWorkspaceNewsAction(eventId, news.id, vazio, dados)
          : createWorkspaceNewsAction(eventId, vazio, dados)
      ).catch(() => ({ error: 'Não foi possível salvar. Seu texto continua aqui.' }));
      if (resultado.error) {
        setMensagem({ texto: resultado.error, erro: true });
        return;
      }
      setMudou(false);
      setMensagem({
        texto: news?.publicado
          ? 'Salvo. A notícia que está no ar já mudou.'
          : 'Salvo como rascunho.',
        erro: false,
      });
      router.refresh();
      irParaParte('fotos');
    });
  }

  return (
    <form onSubmit={salvar} onChange={() => setMudou(true)} className="mt-4 flex flex-col gap-4">
      <label className={ROTULO}>
        Relato
        <textarea
          name="relato"
          required
          rows={8}
          defaultValue={relato.texto}
          placeholder="Conte como foi, com os fatos que a notícia e o WhatsApp vão usar."
          className={AREA}
        />
        {relato.formatado ? (
          <span className="text-xs font-normal text-[#43536b]">
            Este texto tem formatação (negrito, links ou títulos), por isso aparece com os códigos.
          </span>
        ) : null}
      </label>
      <label className={ROTULO}>
        <span>
          Destaques <span className="font-normal text-[#43536b]">(opcional)</span>
        </span>
        <textarea
          name="subtitulo"
          rows={2}
          defaultValue={news?.subtitulo ?? ''}
          placeholder="Uma frase que aparece logo abaixo do título"
          className={AREA}
        />
      </label>
      <label className={ROTULO}>
        Categoria da notícia
        <input
          name="categoria"
          required
          list={`${id}-categorias`}
          defaultValue={news?.categoria ?? 'Notícias'}
          className={ui.campo}
        />
        <datalist id={`${id}-categorias`}>
          <option value="Notícias" />
          <option value="Palavra do Venerável" />
        </datalist>
      </label>

      <PerguntaBiografia valor={news?.biografiaDe} irmaos={irmaosComPagina} />

      <details className="rounded-2xl border border-[#e7dfca] bg-[#fbf7ec] p-4">
        <summary className="min-h-9 cursor-pointer font-extrabold text-[#0b1f3a]">
          Mais opções
          <span className="block text-sm font-normal text-[#43536b]">
            Título próprio, texto diferente para o Site, destaque no Início, data e endereço
          </span>
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <label className={ROTULO}>
            Título da notícia
            <input
              name="titulo"
              maxLength={200}
              defaultValue={news?.titulo ?? tituloDoAcontecimento}
              className={ui.campo}
            />
          </label>
          <label className={ROTULO}>
            Texto diferente para o Site da Loja
            <textarea name="relatoSite" rows={5} defaultValue={paraOSite.texto} className={AREA} />
            <span className="text-xs font-normal text-[#43536b]">
              Em branco, o Site usa o mesmo relato. Preencha quando houver algo que só os Irmãos
              devem ler.
            </span>
          </label>
          <label className="flex min-h-9 items-center gap-3 text-sm text-[#0b1f3a]">
            <input
              type="checkbox"
              name="destaque"
              defaultChecked={Boolean(news?.destaque)}
              className="h-5 w-5"
            />
            Mostrar entre os destaques
          </label>
          <label className="flex min-h-9 items-center gap-3 text-sm text-[#0b1f3a]">
            <input
              type="checkbox"
              name="destaquePrincipal"
              defaultChecked={Boolean(news?.destaquePrincipal)}
              className="h-5 w-5"
            />
            Ser a manchete principal, no lugar da atual
          </label>
          <label className={ROTULO}>
            Data de publicação
            <input
              type="date"
              name="dataPublicacao"
              defaultValue={diaParaCampo(news?.dataPublicacao)}
              className={ui.campo}
            />
          </label>
          <label className={ROTULO}>
            Endereço da página
            <input name="slug" defaultValue={news?.slug ?? ''} className={ui.campo} />
            <span className="text-xs font-normal text-[#43536b]">
              Em branco, nasce do título. Mudar depois de publicada quebra links já enviados.
            </span>
          </label>
        </div>
      </details>

      {mensagem ? (
        <p
          role={mensagem.erro ? 'alert' : 'status'}
          className={`m-0 text-sm font-bold ${mensagem.erro ? 'text-red-700' : 'text-[#1d5a33]'}`}
        >
          {mensagem.texto}
        </p>
      ) : null}
      <p className="m-0 text-sm text-[#43536b]">
        {news?.publicado
          ? 'Esta notícia está no ar. O que você salvar aparece na hora.'
          : 'O que você salva fica como rascunho. Pode começar no celular e terminar no computador.'}
      </p>
      <button type="submit" disabled={salvando} className={`${ui.primario} w-full sm:w-fit`}>
        {salvando ? 'Salvando…' : 'Salvar e ir para as fotos'}
      </button>
    </form>
  );
}
