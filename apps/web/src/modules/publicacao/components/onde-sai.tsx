'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { DestinosDoAcontecimento } from '@vl6/domain';
import { parseBrazilDateTimeLocal } from '@vl6/shared';
import Link from '@/components/link';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { cancelScheduledArchiveItemPublicationAction } from '@/modules/archive/actions/publish-hub-actions';
import {
  cancelarAgendamentoAction,
  publicarAcontecimentoAction,
  type ResultadoPublicacao,
} from '../actions/publicacao-actions';
import { ficaEmRascunho, fraseDosDestinos, normalizarDestinos } from '../lib/destinos';
import { textoDoWhatsApp, type DadosDoWhatsApp } from '../lib/texto-whatsapp';
import { LinkDaParte, Parte } from './partes-da-ficha';

type Lugar = Exclude<keyof DestinosDoAcontecimento, 'notificarIrmaos'>;

const LUGARES: Array<{ chave: Lugar; nome: string; texto: string }> = [
  { chave: 'agenda', nome: 'Agenda', texto: 'Data, hora e local para os Irmãos' },
  { chave: 'noticia', nome: 'Notícias do Portal', texto: 'O relato, para os Irmãos' },
  { chave: 'site', nome: 'Site da Loja', texto: 'A mesma notícia, aberta a todos' },
  { chave: 'acervo', nome: 'Acervo e Galeria', texto: 'Fotos, vídeos e documentos' },
  { chave: 'aviso', nome: 'Aviso aos Irmãos', texto: 'Recado curto no Início do Portal' },
];

const QUANDO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
});

export interface DadosDeOndeSai {
  eventId: string;
  tituloDaNoticia: string | null;
  /** Primeiras linhas do relato, para a prévia. */
  resumoDoRelato: string;
  destaques: string | null;
  capaUrl: string | null;
  whatsapp: Omit<DadosDoWhatsApp, 'slug' | 'noSite'>;
  slug: string | null;
  arquivos: string;
  fotosSemPessoas: number;
  dadosCompletos: boolean;
  rascunho: boolean;
  /** Onde está saindo agora. */
  noAr: DestinosDoAcontecimento;
  /** Escolha inicial: o que está no ar, o agendado ou a sugestão para o rascunho. */
  escolha: DestinosDoAcontecimento;
  avisoTitulo: string | null;
  arquivosNovos: number;
  agendamento: { para: string; erro: string | null } | null;
  /** Agendamentos feitos direto no Acervo, antes da ficha única. */
  acervoAgendado: Array<{ id: string; titulo: string; para: string }>;
  pode: Record<Lugar, boolean>;
  podePublicar: boolean;
}

/**
 * "Onde sai" e "Conferir": uma escolha só para todos os lugares e uma
 * publicação só. Nada muda no Portal antes de "Publicar".
 */
export function OndeSai(dados: DadosDeOndeSai) {
  const router = useRouter();
  // Guarda só o que a pessoa mudou: relato ou fotos novos atualizam o resto.
  const [mudancas, setMudancas] = useState<Partial<DestinosDoAcontecimento>>({});
  const [querWhatsApp, setQuerWhatsApp] = useState(true);
  const [agendar, setAgendar] = useState(false);
  const [quando, setQuando] = useState('');
  const [resultado, setResultado] = useState<ResultadoPublicacao | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [enviando, iniciar] = useTransition();

  const { noAr } = dados;
  const escolhas = normalizarDestinos({ ...dados.escolha, ...mudancas });
  const temNoticia = dados.tituloDaNoticia !== null;

  /** Por que o lugar não pode ser mudado agora; `null` quando pode. */
  function impedimento(lugar: Lugar): string | null {
    if (!dados.podePublicar || !dados.pode[lugar]) return 'Seu perfil não muda este lugar';
    if (lugar === 'acervo' && noAr.acervo) return null;
    if ((lugar === 'noticia' || lugar === 'site') && !temNoticia) return 'Falta contar como foi';
    if (lugar === 'site' && !escolhas.noticia) return 'Só sai no Site o que sai nas Notícias';
    if (lugar === 'acervo' && !dados.arquivos) return 'Falta enviar fotos ou arquivos';
    return null;
  }

  function situacao(lugar: Lugar, texto: string): string {
    if (lugar === 'acervo' && noAr.acervo)
      return dados.arquivosNovos > 0
        ? `No ar. ${dados.arquivosNovos} ${dados.arquivosNovos === 1 ? 'arquivo novo sai' : 'arquivos novos saem'} ao publicar`
        : 'No ar. Para retirar uma foto, exclua em Fotos e arquivos';
    if (noAr[lugar] && !escolhas[lugar]) return 'Sai do ar ao publicar';
    if (noAr[lugar]) return 'No ar';
    if (lugar === 'aviso' && dados.avisoTitulo) return `Rascunho: ${dados.avisoTitulo}`;
    return texto;
  }

  function mudar(chave: keyof DestinosDoAcontecimento, valor: boolean) {
    setResultado(null);
    setMudancas((antes) => ({
      ...antes,
      [chave]: valor,
      // Ligar as Notícias já sugere o Site, como sempre foi.
      ...(chave === 'noticia' && valor ? { site: true } : {}),
    }));
  }

  function executar(passo: () => Promise<ResultadoPublicacao>) {
    setResultado(null);
    iniciar(async () => {
      const resposta = await passo().catch(() => ({
        error: 'Não foi possível concluir. Confira a situação antes de tentar de novo.',
      }));
      setResultado(resposta);
      if (!resposta.error) {
        setMudancas({});
        setAgendar(false);
      }
      router.refresh();
    });
  }

  const quantos = LUGARES.filter((lugar) => escolhas[lugar.chave]).length + (querWhatsApp ? 1 : 0);
  const mudouAlgo =
    LUGARES.some((lugar) => escolhas[lugar.chave] !== noAr[lugar.chave]) ||
    (escolhas.acervo && dados.arquivosNovos > 0);
  const voltaARascunho = ficaEmRascunho(escolhas);
  const textoWhats = textoDoWhatsApp({
    ...dados.whatsapp,
    slug: escolhas.noticia ? dados.slug : null,
    noSite: escolhas.site,
  });
  const dataAgendada = agendar && quando ? parseBrazilDateTimeLocal(quando) : null;
  const rotulo = enviando
    ? 'Publicando…'
    : agendar
      ? 'Agendar'
      : voltaARascunho
        ? 'Voltar a ser rascunho'
        : dados.rascunho
          ? 'Publicar agora'
          : 'Publicar as mudanças';

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoWhats);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setResultado({ error: 'Não foi possível copiar. Selecione o texto e copie.' });
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Parte nome="onde-sai">
        <div className={ui.cartao}>
          <h2 className={ui.subtitulo}>Onde sai</h2>
          <p className="m-0 mt-1 text-sm text-[#43536b]">
            Escolha uma vez. Cada lugar usa os mesmos dados, texto e fotos.
          </p>
          <p aria-live="polite" className="m-0 mt-2 text-sm font-extrabold text-[#0b1f3a]">
            {quantos === 0
              ? 'Nenhum lugar escolhido'
              : `${quantos} ${quantos === 1 ? 'lugar escolhido' : 'lugares escolhidos'}`}
          </p>
          <ul className="m-0 mt-2 list-none p-0">
            {LUGARES.map((lugar) => {
              const motivo = impedimento(lugar.chave);
              return (
                <Chave
                  key={lugar.chave}
                  nome={lugar.nome}
                  texto={motivo ?? situacao(lugar.chave, lugar.texto)}
                  ligada={escolhas[lugar.chave]}
                  travada={motivo !== null || (lugar.chave === 'acervo' && noAr.acervo)}
                  onMudar={(valor) => mudar(lugar.chave, valor)}
                />
              );
            })}
            <Chave
              nome="Texto para o WhatsApp"
              texto="Fica pronto para você copiar"
              ligada={querWhatsApp}
              onMudar={setQuerWhatsApp}
            />
          </ul>
          <Link
            href={`/admin/publicacoes/${dados.eventId}/mais#artes`}
            className="flex min-h-12 items-center justify-between border-t border-[#efe8d6] text-sm font-bold text-[#7d6210]"
          >
            Arte para as redes <span aria-hidden="true">›</span>
          </Link>
          {escolhas.aviso && !noAr.aviso ? (
            <div className="border-t border-[#efe8d6]">
              <Chave
                como="div"
                nome="Notificar os Irmãos"
                texto="Começa desligado. Você decide"
                ligada={escolhas.notificarIrmaos}
                onMudar={(valor) => mudar('notificarIrmaos', valor)}
              />
            </div>
          ) : null}
          <LinkDaParte parte="conferir" className={`${ui.primario} mt-4 w-full lg:hidden`}>
            Conferir e publicar
          </LinkDaParte>
        </div>
      </Parte>

      <Parte nome="conferir">
        <div className={ui.cartao}>
          <h2 className={ui.subtitulo}>Conferir e publicar</h2>
          <p className="m-0 mt-1 text-sm text-[#43536b]">
            É assim que vai aparecer. Nada muda no Portal antes de você confirmar.
          </p>

          {temNoticia && escolhas.noticia ? (
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#e7dfca]">
              {dados.capaUrl ? (
                <img src={dados.capaUrl} alt="" className="aspect-video w-full object-cover" />
              ) : null}
              <div className="p-4">
                <p className="m-0 text-xs font-bold text-[#6b5a22]">
                  {escolhas.site ? 'No Portal e no Site' : 'No Portal'}
                </p>
                <p className="font-display m-0 mt-1 text-xl font-bold leading-tight text-[#0b1f3a]">
                  {dados.tituloDaNoticia}
                </p>
                {dados.destaques ? (
                  <p className="m-0 mt-1 text-sm font-bold text-[#43536b]">{dados.destaques}</p>
                ) : null}
                <p className="m-0 mt-2 whitespace-pre-line text-sm text-[#43536b]">
                  {dados.resumoDoRelato}
                </p>
              </div>
            </div>
          ) : null}

          {querWhatsApp ? (
            <div className="mt-4 rounded-2xl bg-[#eaf3e6] p-4">
              <p className="m-0 text-xs font-bold text-[#1d5a33]">Para o WhatsApp</p>
              <p className="m-0 mt-2 max-h-64 overflow-y-auto whitespace-pre-line text-sm text-[#0b1f3a] [overflow-wrap:anywhere]">
                {textoWhats}
              </p>
              <button
                type="button"
                onClick={() => void copiar()}
                className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-white px-4 text-sm font-extrabold text-[#0b1f3a]"
              >
                <span aria-live="polite">{copiado ? 'Copiado' : 'Copiar o texto'}</span>
              </button>
            </div>
          ) : null}

          <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0 text-sm text-[#0b1f3a]">
            <Conferido
              pronto={dados.dadosCompletos}
              texto={dados.dadosCompletos ? 'Dados completos' : 'Falta título, data ou local'}
            />
            <Conferido
              pronto={temNoticia}
              texto={temNoticia ? 'Relato pronto' : 'Sem relato. Pode publicar assim'}
            />
            <Conferido
              pronto={Boolean(dados.arquivos)}
              texto={dados.arquivos || 'Sem fotos nem arquivos. Pode publicar assim'}
            />
            {dados.fotosSemPessoas > 0 ? (
              <Conferido
                pronto={false}
                texto={`${dados.fotosSemPessoas} ${dados.fotosSemPessoas === 1 ? 'foto' : 'fotos'} sem pessoas marcadas. Pode publicar assim`}
              />
            ) : null}
          </ul>

          {dados.agendamento ? (
            <div
              role={dados.agendamento.erro ? 'alert' : 'status'}
              className="mt-4 rounded-2xl bg-[#f3ead0] p-4 text-sm text-[#665008]"
            >
              <p className="m-0 font-bold">
                {dados.agendamento.erro
                  ? `A publicação marcada para ${QUANDO.format(new Date(dados.agendamento.para))} não saiu inteira. ${dados.agendamento.erro}`
                  : `Marcado para sair em ${QUANDO.format(new Date(dados.agendamento.para))}.`}
              </p>
              {dados.podePublicar ? (
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => executar(() => cancelarAgendamentoAction(dados.eventId))}
                  className="mt-2 min-h-9 font-extrabold underline"
                >
                  {dados.agendamento.erro ? 'Entendi, limpar este aviso' : 'Cancelar o agendamento'}
                </button>
              ) : null}
            </div>
          ) : null}
          {dados.acervoAgendado.map((item) => (
            <div key={item.id} className="mt-3 rounded-2xl bg-[#f3ead0] p-4 text-sm text-[#665008]">
              <p className="m-0 font-bold">
                {item.titulo} já estava marcado para sair no Acervo em{' '}
                {QUANDO.format(new Date(item.para))}.
              </p>
              <button
                type="button"
                disabled={enviando}
                onClick={() =>
                  executar(async () => ({
                    error: (await cancelScheduledArchiveItemPublicationAction(item.id)).error,
                    success: 'Agendamento cancelado.',
                  }))
                }
                className="mt-2 min-h-9 font-extrabold underline"
              >
                Cancelar este agendamento
              </button>
            </div>
          ))}

          {dados.podePublicar ? (
            <>
              <fieldset className="m-0 mt-4 min-w-0 border-0 p-0">
                <legend className="p-0 text-sm font-bold text-[#0b1f3a]">Quando</legend>
                <div className="mt-2 flex gap-2">
                  {[false, true].map((opcao) => (
                    <label
                      key={String(opcao)}
                      className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-sm font-extrabold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#b58a2a] ${
                        agendar === opcao
                          ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                          : 'border-[#d8c98f] bg-white text-[#0b1f3a]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="quando"
                        className="sr-only"
                        checked={agendar === opcao}
                        onChange={() => setAgendar(opcao)}
                      />
                      {opcao ? 'Agendar' : 'Agora'}
                    </label>
                  ))}
                </div>
                {agendar ? (
                  <label className="mt-3 flex flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]">
                    Data e hora
                    <input
                      type="datetime-local"
                      value={quando}
                      onChange={(e) => setQuando(e.target.value)}
                      className={ui.campo}
                    />
                    <span className="text-xs font-normal text-[#43536b]">
                      Sai na primeira visita ao Portal depois dessa hora, em geral em poucos
                      minutos.
                    </span>
                  </label>
                ) : null}
              </fieldset>

              <p className="m-0 mt-4 text-sm font-bold text-[#0b1f3a]">
                {dataAgendada && !Number.isNaN(dataAgendada.getTime())
                  ? `Em ${QUANDO.format(dataAgendada)}. `
                  : ''}
                {fraseDosDestinos(escolhas)}
              </p>
              <button
                type="button"
                disabled={
                  enviando ||
                  !dados.dadosCompletos ||
                  (agendar ? !quando || voltaARascunho : !mudouAlgo && !dados.agendamento)
                }
                onClick={() =>
                  executar(() =>
                    publicarAcontecimentoAction(dados.eventId, escolhas, agendar ? quando : null),
                  )
                }
                className={`${ui.primario} mt-3 w-full disabled:opacity-60`}
              >
                {rotulo}
              </button>
              {!mudouAlgo && !agendar && !dados.agendamento && !resultado ? (
                <p className="m-0 mt-2 text-center text-xs text-[#43536b]">
                  {dados.rascunho
                    ? 'Está guardado como rascunho. Escolha um lugar para publicar.'
                    : 'Tudo já está no ar como escolhido.'}
                </p>
              ) : null}
              {dados.rascunho && mudouAlgo ? (
                <Link
                  href="/admin/novo/publicar"
                  className={`${ui.secundario} mt-2 w-full text-center`}
                >
                  Deixar como rascunho
                </Link>
              ) : null}
            </>
          ) : null}
          {resultado?.error || resultado?.success ? (
            <p
              role={resultado.error ? 'alert' : 'status'}
              className={`m-0 mt-3 text-sm font-bold ${resultado.error ? 'text-red-700' : 'text-[#1d5a33]'}`}
            >
              {resultado.error ?? resultado.success}
            </p>
          ) : null}
        </div>
      </Parte>
    </div>
  );
}

function Conferido({ pronto, texto }: { pronto: boolean; texto: string }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden="true" className={pronto ? 'text-[#1d5a33]' : 'text-[#7d6210]'}>
        {pronto ? '✓' : '•'}
      </span>
      {texto}
    </li>
  );
}

function Chave({
  nome,
  texto,
  ligada,
  travada = false,
  onMudar,
  como: Tag = 'li',
}: {
  nome: string;
  texto: string;
  ligada: boolean;
  travada?: boolean;
  onMudar: (valor: boolean) => void;
  como?: 'li' | 'div';
}) {
  return (
    <Tag className="border-t border-[#efe8d6]">
      <label className={`flex min-h-14 items-center gap-3 py-2 ${travada ? '' : 'cursor-pointer'}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold text-[#0b1f3a]">{nome}</span>
          <span className="block text-sm text-[#43536b] [overflow-wrap:anywhere]">{texto}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={ligada}
          disabled={travada}
          onChange={(e) => onMudar(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#b58a2a] ${
            ligada ? 'bg-[#1d5a33]' : 'bg-[#b9b3a3]'
          } ${travada ? 'opacity-50' : ''}`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${ligada ? 'left-6' : 'left-1'}`}
          />
        </span>
      </label>
    </Tag>
  );
}
