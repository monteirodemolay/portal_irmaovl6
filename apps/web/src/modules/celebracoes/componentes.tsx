'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import {
  salvarMensagemChancelerAction,
  salvarWhatsappFamiliarAction,
  type ComemoracaoActionState,
} from './actions';
import { ASSINATURAS_PUBLICAS } from './assinaturas';
import { linkWhatsapp, numeroWhatsapp } from './semana';

const botaoEscuro =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0b1f3a] px-4 text-sm font-extrabold text-white';
const botaoVerde =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#1f7a43] bg-[#e8f5ec] px-4 text-sm font-extrabold text-[#1f7a43]';
const campo =
  'mt-1 w-full rounded-xl border border-[#d8c98f] bg-white px-3 py-2 text-[15px] text-[#0b1f3a]';

function IconeWhatsapp() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 0 1-13.3 7.9L3 21l1.2-4.5A9 9 0 1 1 21 12z" />
    </svg>
  );
}

/* ---------- Faixa de parabéns ---------- */

export interface ItemFaixa {
  titulo: string;
  texto: string;
  mensagem: string | null;
  assinatura: string | null;
  ehHoje: boolean;
}

const CORES_CONFETE = ['#c9a227', '#f3d98b', '#8a6d12', '#2f5fa8', '#ffffff'];

function Confetes() {
  const pecas = Array.from({ length: 48 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: (i % 12) * 0.12,
    dur: 2.2 + ((i * 7) % 10) / 10,
    cor: CORES_CONFETE[i % CORES_CONFETE.length],
    largura: 6 + (i % 4) * 2,
    redondo: i % 5 === 0,
  }));
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <style>{`@keyframes vl6-confete{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(110vh) rotate(540deg)}}`}</style>
      {pecas.map((p, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: 0,
            left: `${p.left}%`,
            width: p.largura,
            height: p.redondo ? p.largura : p.largura * 1.6,
            borderRadius: p.redondo ? '50%' : 2,
            background: p.cor,
            border: p.cor === '#ffffff' ? '1px solid #c9a227' : undefined,
            animation: `vl6-confete ${p.dur}s ease-in ${p.delay}s 1 both`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Faixa no topo do Início. Nos outros dias da semana tem o × e, fechada,
 * não volta mais naquela semana. No dia da comemoração fica fixa, sem ×, e
 * na primeira entrada do dia caem confetes uma única vez.
 */
export function FaixaParabens({
  nome,
  semana,
  hoje,
  rotuloSemana,
  itens,
}: {
  nome: string;
  semana: string;
  hoje: string;
  rotuloSemana: string;
  itens: ItemFaixa[];
}) {
  const ehDia = itens.some((i) => i.ehHoje);
  const chaveFechada = `vl6-faixa-fechada-${semana}`;
  const [visivel, setVisivel] = useState<boolean>(ehDia);
  const [confete, setConfete] = useState(false);

  useEffect(() => {
    if (ehDia) {
      const chaveConfete = `vl6-confete-${hoje}`;
      const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!semMovimento && !window.localStorage.getItem(chaveConfete)) {
        window.localStorage.setItem(chaveConfete, '1');
        setConfete(true);
        const t = window.setTimeout(() => setConfete(false), 4200);
        return () => window.clearTimeout(t);
      }
      return undefined;
    }
    setVisivel(!window.localStorage.getItem(chaveFechada));
    return undefined;
  }, [ehDia, hoje, chaveFechada]);

  if (!visivel) return null;
  const mensagem = itens.find((i) => i.ehHoje && i.mensagem) ?? null;

  return (
    <section
      className={`relative min-w-0 overflow-hidden rounded-[18px] bg-[#0b1f3a] px-[18px] py-[18px] text-white ${ehDia ? 'border-2 border-[#c9a227]' : ''}`}
    >
      {confete ? <Confetes /> : null}
      {!ehDia ? (
        <button
          type="button"
          aria-label="Fechar a faixa de parabéns"
          onClick={() => {
            window.localStorage.setItem(chaveFechada, '1');
            setVisivel(false);
          }}
          className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full text-2xl text-[#c9a227]"
        >
          ×
        </button>
      ) : null}
      <svg
        aria-hidden="true"
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#c9a227"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2l2.6 6.3 6.4.5-4.9 4.2 1.5 6.3L12 16l-5.6 3.3 1.5-6.3L3 8.8l6.4-.5z" />
      </svg>
      <p className="m-0 mt-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#c9a227]">
        {ehDia ? 'Hoje' : `Semana de ${rotuloSemana}`}
      </p>
      <h2 className="font-display m-0 mt-1 pr-8 text-[26px] font-bold leading-tight">
        {ehDia ? `Hoje é o seu dia, Ir. ${nome}!` : `Parabéns, Ir. ${nome}!`}
      </h2>
      {itens.map((item) => (
        <p key={item.titulo} className="m-0 mt-2 text-[14.5px] leading-relaxed text-[#e8e2cf]">
          {item.texto}
        </p>
      ))}
      {mensagem?.mensagem ? (
        <div className="mt-3 border-t border-[#c9a227]/40 pt-3">
          <p className="font-display m-0 whitespace-pre-line text-[18px] leading-snug text-white">
            “{mensagem.mensagem}”
          </p>
          {mensagem.assinatura ? (
            <p className="m-0 mt-1 text-[12px] font-bold text-[#c9a227]">{mensagem.assinatura}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Diálogo base ---------- */

function useDialogo() {
  const ref = useRef<HTMLDialogElement>(null);
  return {
    ref,
    abrir: () => ref.current?.showModal(),
    fechar: () => ref.current?.close(),
  };
}

function Dialogo({
  dialogo,
  titulo,
  children,
}: {
  dialogo: ReturnType<typeof useDialogo>;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <dialog
      ref={dialogo.ref}
      aria-label={titulo}
      className="m-0 mt-auto w-full max-w-none rounded-t-[22px] bg-[#fffdf7] p-0 text-[#0b1f3a] backdrop:bg-[#0b1f3a]/70 sm:m-auto sm:max-w-lg sm:rounded-[22px]"
    >
      <div className="max-h-[85vh] overflow-y-auto p-[18px]">
        <div className="flex items-center gap-2">
          <p className="m-0 flex-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8a6d12]">
            {titulo}
          </p>
          <button
            type="button"
            aria-label="Fechar"
            onClick={dialogo.fechar}
            className="flex h-11 w-11 items-center justify-center text-2xl text-[#43536b]"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ---------- Roteiro do Chanceler ---------- */

/**
 * Mostra o roteiro como um cartão: títulos com asteriscos (negrito no
 * WhatsApp) viram títulos dourados, linhas com marcador viram lista. O texto
 * copiado e enviado continua o mesmo, sem alteração.
 */
function TextoRoteiro({ texto }: { texto: string }) {
  const blocos = texto.split(/\n{2,}/);
  return (
    <div className="mt-1 max-h-[62vh] overflow-y-auto rounded-2xl border border-[#e7dfca] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#1d2a3f] shadow-[inset_0_3px_0_#c9a227]">
      {blocos.map((bloco, i) => {
        const linhas = bloco.split('\n');
        const titulo = /^\*(.+)\*$/.exec(linhas[0] ?? '');
        const corpo = titulo ? linhas.slice(1) : linhas;
        const itens = corpo.filter((l) => l.startsWith('• '));
        const frases = corpo.filter((l) => !l.startsWith('• '));
        const ehSaudacao = i === 0 || i === blocos.length - 1;
        return (
          <div key={i} className={i ? 'mt-3' : ''}>
            {titulo ? (
              <p className="m-0 mb-1 border-b border-[#efe6cc] pb-1 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a6d12]">
                {titulo[1]}
              </p>
            ) : null}
            {frases.map((f, j) => (
              <p
                key={j}
                className={`m-0 ${ehSaudacao ? 'font-display text-[17px] text-[#0b1f3a]' : ''}`}
              >
                {f}
              </p>
            ))}
            {itens.length ? (
              <ul className="m-0 mt-1 list-none space-y-1.5 p-0">
                {itens.map((l, j) => {
                  const texto = l.slice(2);
                  const data = /^\d{2}\/\d{2}, [^,:]+/.exec(texto)?.[0] ?? '';
                  return (
                    <li key={j} className="flex gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c9a227]"
                      />
                      <span>
                        {data ? <strong className="text-[#0b1f3a]">{data}</strong> : null}
                        {texto.slice(data.length)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function RoteiroChanceler({ texto, rotuloSemana }: { texto: string; rotuloSemana: string }) {
  const dialogo = useDialogo();
  const [copiado, setCopiado] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={dialogo.abrir}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#c9a227] px-4 text-sm font-extrabold text-[#0b1f3a]"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 4h12l4 4v12H4z" />
          <path d="M8 12h8M8 16h5" />
        </svg>
        Roteiro do Chanceler
      </button>
      <Dialogo dialogo={dialogo} titulo={`Roteiro do Chanceler · ${rotuloSemana}`}>
        <TextoRoteiro texto={texto} />
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className={`${botaoEscuro} flex-1`}
            onClick={async () => {
              await navigator.clipboard.writeText(texto);
              setCopiado(true);
            }}
          >
            {copiado ? 'Copiado' : 'Copiar texto'}
          </button>
          <a
            href={linkWhatsapp(null, texto)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${botaoVerde} flex-1`}
          >
            Enviar no WhatsApp
          </a>
        </div>
        <p className="m-0 mt-2 text-[12px] text-[#687386]">
          Texto montado com os fatos da semana fechada, de segunda a domingo.
        </p>
      </Dialogo>
    </>
  );
}

/* ---------- Mensagem exclusiva do Chanceler ---------- */

export function MensagemChanceler({
  chave,
  ano,
  nome,
  dataTexto,
  textoAtual,
  assinaturaAtual,
  exclusiva,
}: {
  chave: string;
  ano: number;
  nome: string;
  dataTexto: string;
  textoAtual: string;
  assinaturaAtual: string | null;
  exclusiva: boolean;
}) {
  const dialogo = useDialogo();
  const [estado, acao, salvando] = useActionState<ComemoracaoActionState, FormData>(
    salvarMensagemChancelerAction,
    { error: null },
  );
  return (
    <>
      <button
        type="button"
        onClick={dialogo.abrir}
        aria-label={`Escrever mensagem para ${nome}`}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-base ${exclusiva ? 'border-[#c9a227] bg-[#c9a227] text-[#0b1f3a]' : 'border-[#c9a227] bg-[#fff8e2] text-[#8a6d12]'}`}
      >
        ✎
      </button>
      <Dialogo dialogo={dialogo} titulo={`Mensagem para ${nome}`}>
        <p className="m-0 text-[12.5px] text-[#687386]">
          Aparece para o Irmão no dia {dataTexto}, na faixa de parabéns, e vai no envio pelo
          WhatsApp.
          {exclusiva ? '' : ' Hoje está com um texto pronto.'}
        </p>
        <form action={acao}>
          <input type="hidden" name="chave" value={chave} />
          <input type="hidden" name="ano" value={ano} />
          <label className="mt-3 block text-xs font-extrabold text-[#43536b]">
            Texto
            <textarea
              name="texto"
              rows={6}
              defaultValue={exclusiva ? textoAtual : ''}
              placeholder={textoAtual}
              className={`${campo} font-display text-[16px] leading-snug`}
            />
          </label>
          <label className="mt-3 block text-xs font-extrabold text-[#43536b]">
            Assinatura
            <select
              name="assinatura"
              defaultValue={assinaturaAtual ?? ASSINATURAS_PUBLICAS[0]}
              className={`${campo} min-h-11`}
            >
              {ASSINATURAS_PUBLICAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <p className="m-0 mt-2 text-[12px] text-[#687386]">
            Deixe o texto vazio e salve para voltar ao texto pronto.
          </p>
          {estado.error ? (
            <p className="m-0 mt-2 text-sm font-bold text-[#9b1c1c]">{estado.error}</p>
          ) : null}
          {estado.success ? (
            <p className="m-0 mt-2 text-sm font-bold text-[#1f7a43]">{estado.success}</p>
          ) : null}
          <button type="submit" disabled={salvando} className={`${botaoEscuro} mt-3 w-full`}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </form>
      </Dialogo>
    </>
  );
}

/* ---------- Envio pelo WhatsApp ---------- */

/** Botão simples: abre o WhatsApp do Irmão (ou a escolha de contato) com o texto. */
export function BotaoWhatsapp({
  numero,
  texto,
  rotulo,
}: {
  numero: string | null;
  texto: string;
  rotulo: string;
}) {
  return (
    <a
      href={linkWhatsapp(numeroWhatsapp(numero), texto)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={rotulo}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f5ec] text-[#1f7a43]"
    >
      <IconeWhatsapp />
    </a>
  );
}

/**
 * Envio para o familiar: com número cadastrado, abre a conversa dele; sem
 * número, permite digitar (e salvar no cadastro, opcional) ou escolher o
 * contato no WhatsApp, por exemplo o próprio Irmão, para repassar.
 */
export function EnvioFamiliar({
  memberId,
  kind,
  filhoId,
  nome,
  detalhe,
  numeroAtual,
  mensagem,
}: {
  memberId: string;
  kind: 'conjuge' | 'filho';
  filhoId: string | null;
  nome: string;
  detalhe: string;
  numeroAtual: string | null;
  mensagem: string;
}) {
  const dialogo = useDialogo();
  const [numero, setNumero] = useState('');
  const [salvar, setSalvar] = useState(true);
  const [estado, acao] = useActionState<ComemoracaoActionState, FormData>(
    salvarWhatsappFamiliarAction,
    { error: null },
  );
  const atual = numeroWhatsapp(numeroAtual);
  return (
    <>
      <button
        type="button"
        onClick={dialogo.abrir}
        aria-label={`Enviar parabéns para ${nome}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f5ec] text-[#1f7a43]"
      >
        <IconeWhatsapp />
      </button>
      <Dialogo dialogo={dialogo} titulo={`Enviar parabéns para ${nome}`}>
        <p className="m-0 text-[12.5px] text-[#687386]">
          {detalhe}
          {atual ? ' · WhatsApp cadastrado' : ' · sem WhatsApp no cadastro'}
        </p>
        <div className="mt-3 whitespace-pre-line rounded-xl bg-[#e7f6dd] p-3 text-[14px] leading-relaxed text-[#1d2a3f]">
          {mensagem}
        </div>
        {atual ? (
          <a
            href={linkWhatsapp(atual, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${botaoVerde} mt-3 w-full`}
          >
            <IconeWhatsapp /> Enviar no WhatsApp de {nome.split(' ')[0]}
          </a>
        ) : (
          <form
            action={(fd) => {
              const destino = numeroWhatsapp(numero);
              if (destino) window.open(linkWhatsapp(destino, mensagem), '_blank', 'noopener');
              if (salvar && destino) acao(fd);
            }}
          >
            <input type="hidden" name="memberId" value={memberId} />
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="filhoId" value={filhoId ?? ''} />
            <label className="mt-3 block text-xs font-extrabold text-[#43536b]">
              WhatsApp do familiar (opcional)
              <input
                name="numero"
                type="tel"
                inputMode="tel"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="(64) 9 0000-0000"
                className={`${campo} min-h-11`}
              />
            </label>
            <label className="mt-2 flex min-h-11 items-center gap-2 text-[13.5px] font-semibold text-[#1d2a3f]">
              <input
                type="checkbox"
                checked={salvar}
                onChange={(e) => setSalvar(e.target.checked)}
                className="h-5 w-5"
              />
              Salvar este número no cadastro do familiar
            </label>
            <button
              type="submit"
              disabled={!numeroWhatsapp(numero)}
              className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#1f7a43] px-4 text-sm font-extrabold text-white disabled:opacity-50"
            >
              Enviar para este número
            </button>
            {estado.error ? (
              <p className="m-0 mt-2 text-sm font-bold text-[#9b1c1c]">{estado.error}</p>
            ) : null}
            {estado.success ? (
              <p className="m-0 mt-2 text-sm font-bold text-[#1f7a43]">{estado.success}</p>
            ) : null}
            <div className="my-3 flex items-center gap-2 text-xs text-[#687386]">
              <span className="h-px flex-1 bg-[#e7dfca]" />
              ou
              <span className="h-px flex-1 bg-[#e7dfca]" />
            </div>
            <a
              href={linkWhatsapp(null, mensagem)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${botaoVerde} w-full`}
            >
              Escolher o contato no WhatsApp
            </a>
            <p className="m-0 mt-2 text-[12px] text-[#687386]">
              Sem o número, escolha o contato, por exemplo o próprio Irmão, para repassar.
            </p>
          </form>
        )}
      </Dialogo>
    </>
  );
}
