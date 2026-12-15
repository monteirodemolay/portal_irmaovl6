'use client';

import { useActionState, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Button, Card, Input, Label, Textarea } from '@vl6/ui';
import {
  publishPalavraDoVeneravelAction,
  type PalavraDoVeneravelActionState,
} from '../actions/palavra-do-veneravel-actions';

export interface PalavraDoVeneravelFormInitial {
  id: string | null;
  tema: string;
  subtitulo: string;
  texto: string;
  imagemCapaUrl: string;
}

/**
 * Formulário simples do Venerável: tema, linha de apoio opcional, texto e
 * foto opcional. A prévia mostra exatamente o padrão de sempre, com
 * saudação e assinatura automáticas, para ele publicar tranquilo pelo
 * celular sem mexer em formatação.
 */
export function PalavraDoVeneravelForm({
  initial,
  veneravelNome,
  gestaoNome,
}: {
  initial: PalavraDoVeneravelFormInitial;
  veneravelNome: string;
  gestaoNome: string | null;
}) {
  const [state, formAction, pending] = useActionState<
    PalavraDoVeneravelActionState,
    FormData
  >(publishPalavraDoVeneravelAction, { error: null });
  const [tema, setTema] = useState(initial.tema);
  const [subtitulo, setSubtitulo] = useState(initial.subtitulo);
  const [texto, setTexto] = useState(initial.texto);
  const [imagemCapaUrl, setImagemCapaUrl] = useState(initial.imagemCapaUrl);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [erroFoto, setErroFoto] = useState<string | null>(null);

  async function handleFoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErroFoto(null);
    setEnviandoFoto(true);
    try {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const result = await upload(
        `palavra-do-veneravel/${crypto.randomUUID()}.${extension}`,
        file,
        {
          access: 'public',
          handleUploadUrl: '/api/conteudo/blob-upload',
          contentType: file.type,
        },
      );
      setImagemCapaUrl(result.url);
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
        index !== 0 || !/^meus (queridos|estimados|queridos e estimados) irm[aã]os,?$/i.test(paragrafo),
    );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={initial.id ?? ''} />
        <input type="hidden" name="imagemCapaUrl" value={imagemCapaUrl} />

        <div className="flex flex-col gap-1.5">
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

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="palavra-subtitulo">Linha de apoio (opcional)</Label>
          <Input
            id="palavra-subtitulo"
            name="subtitulo"
            value={subtitulo}
            onChange={(event) => setSubtitulo(event.target.value)}
            placeholder="Uma frase curta logo abaixo do tema"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="palavra-texto">Texto</Label>
          <Textarea
            id="palavra-texto"
            name="texto"
            required
            rows={14}
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            placeholder="Escreva com calma, um parágrafo de cada vez. A saudação e a assinatura entram sozinhas, no padrão de sempre."
          />
          <p className="text-muted text-xs">
            Separe os parágrafos com uma linha em branco. A formatação é automática e
            sempre igual.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="palavra-foto">Foto de capa (opcional)</Label>
          <Input
            id="palavra-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFoto}
            disabled={enviandoFoto}
          />
          {enviandoFoto && <p className="text-muted text-xs">Enviando a foto…</p>}
          {imagemCapaUrl && !enviandoFoto && (
            <p className="text-muted text-xs">Foto pronta. Ela aparece na prévia ao lado.</p>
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
          (vl6.com.br), sempre nos dois lugares. O rascunho fica só aqui, até você
          publicar.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            name="intent"
            value="publicar"
            disabled={pending || enviandoFoto}
            className="min-h-12 flex-1 rounded-full px-6 text-base font-bold sm:flex-none"
          >
            {pending ? 'Publicando…' : 'Publicar a palavra'}
          </Button>
          <Button
            type="submit"
            name="intent"
            value="rascunho"
            variant="outline"
            disabled={pending || enviandoFoto}
            className="min-h-12 flex-1 rounded-full px-6 text-base font-bold sm:flex-none"
          >
            Salvar rascunho
          </Button>
        </div>
      </form>

      <Card className="h-fit p-5 shadow-sm sm:p-6" aria-label="Prévia da palavra">
        <p className="vl6-eyebrow">Prévia, no padrão de sempre</p>
        {imagemCapaUrl && (
          <img
            src={imagemCapaUrl}
            alt=""
            className="mt-4 h-44 w-full rounded-2xl object-cover"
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
          <strong>{veneravelNome}</strong>
          <br />
          Venerável Mestre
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
