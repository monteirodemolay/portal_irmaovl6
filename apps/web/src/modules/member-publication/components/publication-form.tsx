'use client';

import { useActionState, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { savePublicationAction, type PublicationActionState } from '../actions/publication-actions';

export interface PublicationFormValues {
  id: string | null;
  estante: 'maconico' | 'geral';
  tipo: string;
  titulo: string;
  subtitulo: string;
  etiquetas: string;
  formato: 'texto' | 'pdf' | 'link';
  texto: string;
  arquivoUrl: string;
  arquivoNome: string;
  linkExterno: string;
  isbnDoi: string;
  capaUrl: string;
  eventId: string;
  coautoresMemberIds: string[];
  coautoresExternos: string;
  visibilidade: 'site' | 'irmaos' | 'grau';
  grauMinimo: 'aprendiz' | 'companheiro' | 'mestre';
  semConteudoReservado: boolean;
}

export interface Opcao {
  id: string;
  rotulo: string;
}

const TIPOS: Opcao[] = [
  { id: 'artigo', rotulo: 'Artigo' },
  { id: 'peca_arquitetura', rotulo: 'Peça de arquitetura' },
  { id: 'estudo', rotulo: 'Estudo' },
  { id: 'discurso', rotulo: 'Discurso ou palestra' },
  { id: 'texto', rotulo: 'Texto ou crônica' },
  { id: 'poema', rotulo: 'Poema' },
  { id: 'livro_capitulo', rotulo: 'Livro ou capítulo publicado fora' },
  { id: 'video_audio', rotulo: 'Vídeo ou áudio' },
  { id: 'outra', rotulo: 'Outra produção' },
];

const rotulo = 'flex min-w-0 flex-col gap-1.5 text-[15px] font-extrabold text-[#0b1f3a]';
const campo =
  'min-h-11 w-full min-w-0 rounded-xl border border-[#e4dcc6] bg-white px-3 text-[15px] font-normal text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b58a2a]';
const legenda = 'p-0 text-[15px] font-extrabold text-[#0b1f3a]';

function escolha(ativo: boolean): string {
  return `min-h-11 rounded-2xl px-4 py-2 text-left text-sm font-extrabold ${
    ativo
      ? 'border border-[#0b1f3a] bg-[#0b1f3a] text-white'
      : 'border border-[#c9a54a] bg-white text-[#0b1f3a] hover:bg-[#f7f1df]'
  }`;
}

async function enviarArquivo(file: File): Promise<string> {
  const resposta = await fetch('/api/publicacoes/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, mimeType: file.type, sizeBytes: file.size }),
  });
  const dados = (await resposta.json().catch(() => ({}))) as { uploadUrl?: string; error?: string };
  if (!resposta.ok || !dados.uploadUrl)
    throw new Error(dados.error || 'Não foi possível preparar o envio.');
  const alvo = new URL(dados.uploadUrl);
  alvo.searchParams.set('filename', file.name);
  const envio = await fetch(alvo.toString(), {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  const retorno = (await envio.json().catch(() => ({}))) as { file?: { url?: string } };
  if (!envio.ok || !retorno.file?.url)
    throw new Error('O envio não foi confirmado. Tente de novo.');
  return retorno.file.url;
}

function Botoes({ pedeSite }: { pedeSite: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="submit"
        name="acao"
        value="publicar"
        disabled={pending}
        className="min-h-12 rounded-full bg-[#0b1f3a] px-6 text-[15px] font-extrabold text-white disabled:opacity-60"
      >
        {pending ? 'Salvando…' : pedeSite ? 'Salvar e enviar para aprovação' : 'Salvar e publicar'}
      </button>
      <button
        type="submit"
        name="acao"
        value="rascunho"
        disabled={pending}
        className="min-h-12 rounded-full border border-[#c9a54a] bg-white px-6 text-[15px] font-extrabold text-[#0b1f3a] disabled:opacity-60"
      >
        Salvar como rascunho
      </button>
    </div>
  );
}

/**
 * Formulário de Publicação (prévia aprovada por Luís em 21/12/2026):
 * estante, tipo, título, formato, coautores, Sessão, quem vê. O texto usa
 * marcação simples, sem HTML; a barra só insere as marcas.
 */
export function PublicationForm({
  inicial,
  irmaos,
  eventos,
  autorMemberId,
  autorNome,
  motivoDevolucao,
}: {
  inicial: PublicationFormValues;
  irmaos: Opcao[];
  eventos: Opcao[];
  /** Gestão lançando em nome deste Irmão. */
  autorMemberId?: string | null;
  autorNome?: string | null;
  motivoDevolucao?: string | null;
}) {
  const [estado, acao] = useActionState<PublicationActionState, FormData>(savePublicationAction, {
    error: null,
  });
  const [estante, setEstante] = useState(inicial.estante);
  const [formato, setFormato] = useState(inicial.formato);
  const [visibilidade, setVisibilidade] = useState(inicial.visibilidade);
  const [texto, setTexto] = useState(inicial.texto);
  const [arquivo, setArquivo] = useState({ url: inicial.arquivoUrl, nome: inicial.arquivoNome });
  const [capaUrl, setCapaUrl] = useState(inicial.capaUrl);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [coautores, setCoautores] = useState<string[]>(inicial.coautoresMemberIds);
  const [busca, setBusca] = useState('');
  const textoRef = useRef<HTMLTextAreaElement>(null);

  const nomes = useMemo(() => new Map(irmaos.map((i) => [i.id, i.rotulo])), [irmaos]);
  const sugestoes = useMemo(() => {
    const termo = busca
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (termo.length < 2) return [];
    return irmaos
      .filter(
        (i) =>
          !coautores.includes(i.id) &&
          i.id !== autorMemberId &&
          i.rotulo
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .includes(termo),
      )
      .slice(0, 6);
  }, [busca, irmaos, coautores, autorMemberId]);

  function marcar(antes: string, depois = '', linha = false) {
    const el = textoRef.current;
    if (!el) return;
    const ini = el.selectionStart;
    const fim = el.selectionEnd;
    const sel = texto.slice(ini, fim) || (linha ? '' : 'texto');
    const prefixo = linha && ini > 0 && texto[ini - 1] !== '\n' ? '\n' : '';
    const novo = texto.slice(0, ini) + prefixo + antes + sel + depois + texto.slice(fim);
    setTexto(novo);
    requestAnimationFrame(() => {
      el.focus();
      const pos = ini + prefixo.length + antes.length + sel.length + depois.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function aoEscolher(file: File | undefined, tipo: 'pdf' | 'capa') {
    if (!file) return;
    setErroEnvio(null);
    setEnviando(tipo === 'pdf' ? 'Enviando o PDF…' : 'Enviando a capa…');
    try {
      const url = await enviarArquivo(file);
      if (tipo === 'pdf') setArquivo({ url, nome: file.name });
      else setCapaUrl(url);
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : 'Não foi possível enviar.');
    } finally {
      setEnviando(null);
    }
  }

  const pedeSite = visibilidade === 'site';

  return (
    <form action={acao} className="flex min-w-0 flex-col gap-6">
      {inicial.id ? <input type="hidden" name="id" value={inicial.id} /> : null}
      {autorMemberId ? <input type="hidden" name="autorMemberId" value={autorMemberId} /> : null}
      <input type="hidden" name="estante" value={estante} />
      <input type="hidden" name="formato" value={formato} />
      <input type="hidden" name="visibilidade" value={visibilidade} />
      <input type="hidden" name="arquivoUrl" value={formato === 'pdf' ? arquivo.url : ''} />
      <input type="hidden" name="arquivoNome" value={formato === 'pdf' ? arquivo.nome : ''} />
      <input type="hidden" name="capaUrl" value={capaUrl} />
      {coautores.map((id) => (
        <input key={id} type="hidden" name="coautoresMemberIds" value={id} />
      ))}

      {autorNome ? (
        <p className="m-0 rounded-2xl bg-[#f7f1df] p-4 text-[15px] text-[#43536b]">
          Lançando em nome de <strong className="text-[#0b1f3a]">{autorNome}</strong>.
        </p>
      ) : null}
      {motivoDevolucao ? (
        <p className="m-0 rounded-2xl border border-[#e3c77a] bg-[#fbf6e6] p-4 text-[15px] text-[#43536b]">
          <strong className="text-[#0b1f3a]">Pedido de site devolvido:</strong> {motivoDevolucao}
        </p>
      ) : null}

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legenda}>1. Estante</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ['maconico', 'Conhecimento maçônico'],
              ['geral', 'Conhecimento geral'],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={estante === id}
              onClick={() => {
                setEstante(id);
                if (!inicial.id) setVisibilidade(id === 'maconico' ? 'grau' : 'irmaos');
              }}
              className={escolha(estante === id)}
            >
              {nome}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
        <label className={rotulo}>
          2. Tipo
          <select name="tipo" defaultValue={inicial.tipo} className={campo}>
            {TIPOS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Temas (separe por vírgula)
          <input
            name="etiquetas"
            defaultValue={inicial.etiquetas}
            placeholder="simbolismo, história da Loja"
            className={campo}
          />
        </label>
      </div>

      <label className={rotulo}>
        3. Título
        <input
          name="titulo"
          required
          maxLength={160}
          defaultValue={inicial.titulo}
          className={campo}
        />
      </label>
      <label className={rotulo}>
        Subtítulo (opcional)
        <input
          name="subtitulo"
          maxLength={240}
          defaultValue={inicial.subtitulo}
          className={campo}
        />
      </label>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legenda}>4. Formato</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ['texto', 'Texto no Portal'],
              ['pdf', 'PDF anexo'],
              ['link', 'Link externo'],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={formato === id}
              onClick={() => setFormato(id)}
              className={escolha(formato === id)}
            >
              {nome}
            </button>
          ))}
        </div>
        {formato === 'texto' ? (
          <div className="mt-3 min-w-0 rounded-2xl border border-[#e4dcc6] bg-white">
            <div
              className="flex flex-wrap gap-1 border-b border-[#efe8d6] p-2"
              role="toolbar"
              aria-label="Formatação"
            >
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 text-sm font-extrabold hover:bg-[#f7f1df]"
                onClick={() => marcar('## ', '', true)}
              >
                Intertítulo
              </button>
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 text-sm font-extrabold hover:bg-[#f7f1df]"
                onClick={() => marcar('**', '**')}
              >
                Negrito
              </button>
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 text-sm italic hover:bg-[#f7f1df]"
                onClick={() => marcar('*', '*')}
              >
                Itálico
              </button>
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 text-sm font-extrabold hover:bg-[#f7f1df]"
                onClick={() => marcar('> ', '', true)}
              >
                Citação
              </button>
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 text-sm font-extrabold hover:bg-[#f7f1df]"
                onClick={() => marcar('- ', '', true)}
              >
                Lista
              </button>
            </div>
            <label className="sr-only" htmlFor="texto-publicacao">
              Texto
            </label>
            <textarea
              id="texto-publicacao"
              ref={textoRef}
              name="texto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={14}
              className="block w-full min-w-0 resize-y rounded-b-2xl border-0 p-3 text-[16px] leading-relaxed text-[#0b1f3a] focus-visible:outline-none"
              placeholder="Escreva aqui. Deixe uma linha em branco entre os parágrafos."
            />
          </div>
        ) : null}
        {formato === 'pdf' ? (
          <div className="mt-3 rounded-2xl border border-dashed border-[#c9a54a] p-4 text-[15px] text-[#43536b]">
            {arquivo.url ? (
              <p className="m-0">
                Arquivo enviado: <strong className="text-[#0b1f3a]">{arquivo.nome || 'PDF'}</strong>
              </p>
            ) : (
              <p className="m-0">
                Escolha o PDF (até 20 MB). Ele fica na pasta restrita do Portal.
              </p>
            )}
            <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#c9a54a] px-4 text-sm font-extrabold text-[#0b1f3a]">
              {arquivo.url ? 'Trocar o PDF' : 'Escolher o PDF'}
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={(e) => aoEscolher(e.target.files?.[0], 'pdf')}
              />
            </label>
          </div>
        ) : null}
        {formato === 'link' ? (
          <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            <label className={rotulo}>
              Link
              <input
                name="linkExterno"
                type="url"
                placeholder="https://"
                defaultValue={inicial.linkExterno}
                className={campo}
              />
            </label>
            <label className={rotulo}>
              ISBN ou DOI (opcional)
              <input name="isbnDoi" defaultValue={inicial.isbnDoi} className={campo} />
            </label>
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[15px] text-[#43536b]">
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#e4dcc6] px-4 text-sm font-extrabold text-[#0b1f3a]">
            {capaUrl ? 'Trocar a capa' : 'Capa (opcional)'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => aoEscolher(e.target.files?.[0], 'capa')}
            />
          </label>
          {capaUrl ? (
            <button
              type="button"
              className="min-h-11 text-sm font-extrabold text-[#8a6a1f] underline"
              onClick={() => setCapaUrl('')}
            >
              Tirar a capa
            </button>
          ) : null}
          {enviando ? <span role="status">{enviando}</span> : null}
          {erroEnvio ? (
            <span role="alert" className="text-[#9b2c2c]">
              {erroEnvio}
            </span>
          ) : null}
        </div>
      </fieldset>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
        <div className={rotulo}>
          <label htmlFor="busca-coautor">5. Coautores da Loja</label>
          <input
            id="busca-coautor"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Digite o nome do Irmão"
            className={campo}
            autoComplete="off"
          />
          {sugestoes.length > 0 ? (
            <ul className="m-0 grid list-none gap-1 p-0">
              {sugestoes.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="min-h-10 w-full rounded-xl px-3 text-left text-sm font-bold hover:bg-[#f7f1df]"
                    onClick={() => {
                      setCoautores((c) => [...c, s.id].slice(0, 10));
                      setBusca('');
                    }}
                  >
                    {s.rotulo}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {coautores.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {coautores.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`Tirar ${nomes.get(id) ?? 'coautor'}`}
                  onClick={() => setCoautores((c) => c.filter((x) => x !== id))}
                  className="min-h-9 rounded-full border border-[#e4dcc6] px-3 text-sm font-bold"
                >
                  {nomes.get(id) ?? 'Irmão'} ×
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <label className={rotulo}>
          Coautores de fora (nomes separados por vírgula)
          <input
            name="coautoresExternos"
            defaultValue={inicial.coautoresExternos}
            className={campo}
          />
        </label>
      </div>

      <label className={rotulo}>
        Apresentada em Loja (opcional)
        <select name="eventId" defaultValue={inicial.eventId} className={campo}>
          <option value="">Não foi apresentada em Loja</option>
          {eventos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.rotulo}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legenda}>6. Quem vê</legend>
        <div className="mt-2 flex flex-col gap-2">
          {(
            [
              [
                'site',
                'Site público',
                'Qualquer pessoa, em Produções dos Irmãos, depois do sim do Venerável Mestre ou da Administração.',
              ],
              ['irmaos', 'Todos os Irmãos', 'Qualquer Irmão com acesso ao Portal.'],
              [
                'grau',
                'A partir de um grau',
                'O Portal confere o grau no cadastro e esconde dos demais.',
              ],
            ] as const
          ).map(([id, nome, sub]) => (
            <button
              key={id}
              type="button"
              aria-pressed={visibilidade === id}
              onClick={() => setVisibilidade(id)}
              className={`min-h-11 rounded-2xl px-4 py-3 text-left ${
                visibilidade === id
                  ? 'border-2 border-[#0b1f3a] bg-[#f7f1df]'
                  : 'border border-[#e4dcc6] bg-white'
              }`}
            >
              <strong className="block text-[15px] text-[#0b1f3a]">{nome}</strong>
              <span className="block text-sm text-[#5b6472]">{sub}</span>
            </button>
          ))}
        </div>
        {visibilidade === 'grau' ? (
          <label className="mt-3 flex flex-wrap items-center gap-2 text-[15px] font-bold text-[#0b1f3a]">
            Grau mínimo
            <select
              name="grauMinimo"
              defaultValue={inicial.grauMinimo}
              className={`${campo} w-auto`}
            >
              <option value="aprendiz">Aprendiz</option>
              <option value="companheiro">Companheiro</option>
              <option value="mestre">Mestre</option>
            </select>
          </label>
        ) : null}
        {pedeSite ? (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#e3c77a] bg-[#fbf6e6] p-4 text-[15px] text-[#43536b]">
            <p className="m-0">
              Até o sim, a publicação fica visível só para os Irmãos. Ao mudar o texto depois de
              aprovada, ela volta para a fila.
            </p>
            {estante === 'maconico' ? (
              <label className="flex items-start gap-3 font-extrabold text-[#0b1f3a]">
                <input
                  type="checkbox"
                  name="semConteudoReservado"
                  defaultChecked={inicial.semConteudoReservado}
                  className="mt-0.5 h-6 w-6 shrink-0"
                />
                <span>Este texto não traz conteúdo ritualístico reservado</span>
              </label>
            ) : null}
          </div>
        ) : null}
      </fieldset>

      {estado.error ? (
        <p
          role="alert"
          className="m-0 rounded-2xl bg-[#fdecec] p-4 text-[15px] font-bold text-[#9b2c2c]"
        >
          {estado.error}
        </p>
      ) : null}
      <Botoes pedeSite={pedeSite} />
    </form>
  );
}
