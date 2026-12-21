'use client';

import { useActionState, useRef, useState } from 'react';
import { Button, Card, Input, Label, Textarea } from '@vl6/ui';
import {
  deletePalavraDoVeneravelAction,
  publishPalavraDoVeneravelAction,
  type PalavraDoVeneravelActionState,
} from '../actions/palavra-do-veneravel-actions';
import { DeleteButton } from '@/components/admin/delete-button';
import { uploadPhotoFromBrowser } from '@/lib/media/upload-photo-from-browser';
import { htmlColadoParaTexto } from '../lib/palavra-negrito';

export interface PalavraDoVeneravelFormInitial {
  id: string | null;
  tema: string;
  subtitulo: string;
  texto: string;
  imagemCapaUrl: string;
  /** Member.id de quem assina (Gestão vigente); vazio usa o Venerável. */
  assinanteMemberId: string;
  /** Agendamento atual em ISO, quando a palavra já está agendada. */
  agendadoParaIso: string | null;
  /** Data da palavra (AAAA-MM-DD) que aparece no título; vazio usa hoje. */
  dataPalavra: string;
}

export interface PalavraAssinanteOption {
  memberId: string;
  nome: string;
  cargoLabel: string;
  ehVeneravel: boolean;
}

function hojeLocal(): string {
  const data = new Date();
  const pad = (valor: number) => String(valor).padStart(2, '0');
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

function horaLocal(iso: string | null): string {
  if (!iso) return '00:00';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '00:00';
  const pad = (valor: number) => String(valor).padStart(2, '0');
  return `${pad(data.getHours())}:${pad(data.getMinutes())}`;
}

/**
 * Formulário simples do Venerável: tema, linha de apoio opcional, texto,
 * foto opcional, quem assina (ele ou o substituto, sempre da Gestão
 * vigente) e agendamento opcional. Sem evento: a Palavra nunca depende de
 * acontecimento. A prévia mostra exatamente o padrão de sempre, com
 * saudação e assinatura automáticas, para ele publicar tranquilo pelo
 * celular sem mexer em formatação.
 */
export function PalavraDoVeneravelForm({
  initial,
  assinantes,
  gestaoNome,
}: {
  initial: PalavraDoVeneravelFormInitial;
  assinantes: PalavraAssinanteOption[];
  gestaoNome: string | null;
}) {
  const [state, formAction, pending] = useActionState<PalavraDoVeneravelActionState, FormData>(
    publishPalavraDoVeneravelAction,
    { error: null },
  );
  const [tema, setTema] = useState(initial.tema);
  const [subtitulo, setSubtitulo] = useState(initial.subtitulo);
  const [texto, setTexto] = useState(initial.texto);
  const [imagemCapaUrl, setImagemCapaUrl] = useState(initial.imagemCapaUrl);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const veneravel = assinantes.find((item) => item.ehVeneravel) ?? assinantes[0];
  const [assinanteMemberId, setAssinanteMemberId] = useState(
    initial.assinanteMemberId || veneravel?.memberId || '',
  );
  const assinante = assinantes.find((item) => item.memberId === assinanteMemberId) ?? veneravel;
  const [dataPalavra, setDataPalavra] = useState(initial.dataPalavra || hojeLocal());
  const [horaAgendamento, setHoraAgendamento] = useState(horaLocal(initial.agendadoParaIso));
  // A intenção vai num campo escondido gravado no clique: depender do
  // name/value do botão de envio fazia "Publicar" chegar como rascunho.
  const intentRef = useRef<HTMLInputElement>(null);
  const agendadoParaRef = useRef<HTMLInputElement>(null);

  function marcarIntent(intent: 'publicar' | 'agendar' | 'rascunho') {
    if (intentRef.current) intentRef.current.value = intent;
    if (agendadoParaRef.current) {
      agendadoParaRef.current.value =
        intent === 'agendar' && dataPalavra
          ? new Date(`${dataPalavra}T${horaAgendamento || '00:00'}:00`).toISOString()
          : '';
    }
  }

  async function handleFoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErroFoto(null);
    setEnviandoFoto(true);
    try {
      // Wix Media, pasta ano > mês > "AAAA-MM-DD Palavra do Venerável - tema".
      const url = await uploadPhotoFromBrowser(file, {
        titulo: tema.trim() ? `Palavra do Venerável - ${tema.trim()}` : 'Palavra do Venerável',
        data: dataPalavra,
        categoria: 'Palavra do Venerável',
        blobPrefix: 'palavra-do-veneravel',
      });
      setImagemCapaUrl(url);
    } catch {
      setErroFoto('Não foi possível enviar a foto. Tente de novo.');
    } finally {
      setEnviandoFoto(false);
    }
  }

  const paragrafos = texto
    .split(/\n\s*\n/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean)
    .filter(
      (paragrafo, index) =>
        index !== 0 ||
        !/^meus (queridos|estimados|queridos e estimados) irm[aã]os,?$/i.test(paragrafo),
    );

  return (
    <div className="grid w-full min-w-0 max-w-full grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <form
        action={formAction}
        className="flex w-full min-w-0 max-w-full flex-col gap-4 [&>*]:min-w-0"
      >
        <input type="hidden" name="id" value={initial.id ?? ''} />
        <input type="hidden" name="imagemCapaUrl" value={imagemCapaUrl} />
        <input type="hidden" name="intent" defaultValue="rascunho" ref={intentRef} />
        <input type="hidden" name="agendadoPara" defaultValue="" ref={agendadoParaRef} />

        <div className="flex min-w-0 max-w-full flex-col gap-1.5">
          <Label htmlFor="palavra-tema">Tema da palavra</Label>
          <Input
            id="palavra-tema"
            name="tema"
            required
            value={tema}
            onChange={(event) => setTema(event.target.value)}
            placeholder="Ex.: O que levaremos para o próximo ano?"
          />
        </div>

        <div className="flex min-w-0 max-w-full flex-col gap-1.5">
          <Label htmlFor="palavra-subtitulo">Linha de apoio (opcional)</Label>
          <Input
            id="palavra-subtitulo"
            name="subtitulo"
            value={subtitulo}
            onChange={(event) => setSubtitulo(event.target.value)}
            placeholder="Uma frase curta logo abaixo do tema"
          />
        </div>

        <div className="flex min-w-0 max-w-full flex-col gap-1.5">
          <Label htmlFor="palavra-texto">Texto</Label>
          <Textarea
            id="palavra-texto"
            name="texto"
            required
            rows={14}
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            onPaste={(event) => {
              // Texto colado do Word, do Google Docs ou de um e-mail: o
              // negrito entra como **texto**, para ninguém perder o destaque.
              const html = event.clipboardData.getData('text/html');
              if (!html) return;
              const colado = htmlColadoParaTexto(html);
              if (!colado.includes('**')) return;
              event.preventDefault();
              const caixa = event.currentTarget;
              const inicio = caixa.selectionStart ?? texto.length;
              const fim = caixa.selectionEnd ?? texto.length;
              setTexto(texto.slice(0, inicio) + colado + texto.slice(fim));
            }}
            placeholder="Escreva com calma, um parágrafo de cada vez. A saudação e a assinatura entram sozinhas, no padrão de sempre."
          />
          <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
            Separe os parágrafos com uma linha em branco. Para negrito, use *texto* ou **texto**; ao
            colar um texto com negrito, ele já vem marcado assim. O resto da formatação é automática
            e sempre igual.
          </p>
        </div>

        <div className="flex min-w-0 max-w-full flex-col gap-1.5">
          <Label htmlFor="palavra-assinante">Quem assina</Label>
          <select
            id="palavra-assinante"
            name="assinanteMemberId"
            value={assinanteMemberId}
            onChange={(event) => setAssinanteMemberId(event.target.value)}
            className="border-border bg-surface text-foreground box-border min-h-11 w-full min-w-0 max-w-full rounded-xl border px-3 text-base"
          >
            {assinantes.map((item) => (
              <option key={item.memberId} value={item.memberId}>
                {item.nome} — {item.cargoLabel}
                {item.ehVeneravel ? '' : ' (substituto)'}
              </option>
            ))}
          </select>
          <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
            A assinatura vem da Gestão vigente{gestaoNome ? ` (${gestaoNome})` : ''}: o Venerável
            Mestre ou o substituto escolhido aqui. Nada é digitado à mão.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <div className="flex min-w-0 max-w-full flex-col gap-1.5">
            <Label htmlFor="palavra-data">Data da palavra</Label>
            <Input
              id="palavra-data"
              name="dataPalavra"
              type="date"
              required
              value={dataPalavra}
              onChange={(event) => setDataPalavra(event.target.value)}
            />
            <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
              É a data que aparece no título: “Palavra do Venerável -{' '}
              {dataPalavra ? dataPalavra.split('-').reverse().join('/') : 'DD/MM/AAAA'}
              ”. O tema, acima, é o assunto.
            </p>
          </div>
          <div className="flex min-w-0 max-w-full flex-col gap-1.5">
            <Label htmlFor="palavra-hora">Hora, se for agendar</Label>
            <Input
              id="palavra-hora"
              type="time"
              value={horaAgendamento}
              onChange={(event) => setHoraAgendamento(event.target.value)}
            />
            <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
              Para agendar, vale a data ao lado nesta hora. Para sair na hora, use “Publicar a
              palavra” — a data do título continua a escolhida.
            </p>
          </div>
        </div>

        <div className="flex min-w-0 max-w-full flex-col gap-1.5">
          <Label htmlFor="palavra-foto">Foto de capa (opcional)</Label>
          <Input
            id="palavra-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFoto}
            disabled={enviandoFoto}
          />
          {enviandoFoto && (
            <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
              Enviando a foto…
            </p>
          )}
          {imagemCapaUrl && !enviandoFoto && (
            <p className="text-muted min-w-0 break-words text-xs [overflow-wrap:anywhere]">
              Foto pronta. Ela aparece na prévia ao lado.
            </p>
          )}
          {erroFoto && <p className="text-sm text-red-700">{erroFoto}</p>}
        </div>

        {state.error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            {state.success}
          </p>
        )}

        <p className="text-muted text-sm">
          Ao publicar, a palavra aparece no Portal do Irmão e na página pública da Loja
          (vl6.com.br), sempre nos dois lugares. O rascunho e a agendada ficam só aqui, até entrar
          no ar. Não precisa de evento.
        </p>

        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button
            type="submit"
            onClick={() => marcarIntent('publicar')}
            disabled={pending || enviandoFoto}
            className="min-h-12 w-full min-w-0 whitespace-normal break-words rounded-full px-4 text-base font-bold sm:w-auto sm:flex-1 sm:px-6"
          >
            {pending ? 'Publicando…' : 'Publicar a palavra'}
          </Button>
          <Button
            type="submit"
            variant="outline"
            onClick={() => marcarIntent('agendar')}
            disabled={pending || enviandoFoto || !dataPalavra}
            className="min-h-12 w-full min-w-0 whitespace-normal break-words rounded-full px-4 text-base font-bold sm:w-auto sm:flex-1 sm:px-6"
          >
            Agendar publicação
          </Button>
          <Button
            type="submit"
            variant="outline"
            onClick={() => marcarIntent('rascunho')}
            disabled={pending || enviandoFoto}
            className="min-h-12 w-full min-w-0 whitespace-normal break-words rounded-full px-4 text-base font-bold sm:w-auto sm:flex-1 sm:px-6"
          >
            Salvar rascunho
          </Button>
        </div>

        {initial.id && (
          <div className="min-w-0 rounded-2xl border border-red-200 p-4">
            <p className="font-semibold">Palavra errada?</p>
            <p className="text-muted mt-1 break-words text-sm leading-6">
              Excluir apaga do Portal do Irmão e do site público (vl6.com.br), nos dois lugares, com
              confirmação antes.
            </p>
            <DeleteButton
              action={deletePalavraDoVeneravelAction.bind(null, initial.id)}
              confirmMessage="Excluir esta Palavra do Portal do Irmão e do site público (vl6.com.br)?"
              label="Excluir esta Palavra dos dois lugares"
              variant="destructive"
              redirectTo="/palavra-do-veneravel/publicar"
              className="mt-3 min-h-12 w-full whitespace-normal break-words px-4 text-base sm:w-auto"
            />
          </div>
        )}
      </form>

      <Card
        className="h-fit w-full min-w-0 max-w-full break-words p-4 shadow-sm [overflow-wrap:anywhere] sm:p-6"
        aria-label="Prévia da palavra"
      >
        <p className="vl6-eyebrow">Prévia, no padrão de sempre</p>
        {imagemCapaUrl && (
          <img
            src={imagemCapaUrl}
            alt=""
            className="mt-4 h-44 w-full max-w-full rounded-2xl object-cover"
          />
        )}
        <p className="font-display mt-4 text-xl font-bold uppercase leading-snug">
          {tema.trim() || 'Tema da palavra'}
        </p>
        {subtitulo.trim() && <p className="mt-2 italic">{subtitulo.trim()}</p>}
        <p className="mt-4">Meus queridos Irmãos,</p>
        {paragrafos.length > 0 ? (
          paragrafos.map((paragrafo, index) => (
            <p key={index} className="mt-3 leading-7">
              {paragrafo}
            </p>
          ))
        ) : (
          <p className="text-muted mt-3 leading-7">O texto aparece aqui enquanto você escreve.</p>
        )}
        <p className="mt-6 leading-6">
          <strong>{assinante?.nome ?? ''}</strong>
          <br />
          {assinante && !assinante.ehVeneravel
            ? `${assinante.cargoLabel}, substituto do Venerável Mestre`
            : 'Venerável Mestre'}
          <br />
          Loja Maçônica Verdadeira Luz nº 06
          {gestaoNome && (
            <>
              <br />
              Gestão {gestaoNome}
            </>
          )}
          <br />
          <em>“Fortalecendo Laços, Construindo o Futuro.”</em>
        </p>
      </Card>
    </div>
  );
}
