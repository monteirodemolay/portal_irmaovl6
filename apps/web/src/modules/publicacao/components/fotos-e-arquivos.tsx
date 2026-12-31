'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gestaoUi as ui } from '@/components/gestao-ui';
import {
  deleteDraftArchiveItemAction,
  setArchiveItemInstagramLinkAction,
  type ArchiveItemSummaryMedia,
} from '@/modules/archive/actions/publish-hub-actions';
import { CoverPositionPicker } from '@/modules/archive/components/cover-position-picker';
import { BatchMetadataPanel } from '@/modules/archive/components/publish-hub/batch-metadata-panel';
import { ImportFromUrlPanel } from '@/modules/archive/components/publish-hub/import-from-url-panel';
import { PeoplePicker } from '@/modules/archive/components/publish-hub/people-picker';
import { PhotoPeopleReviewModal } from '@/modules/archive/components/publish-hub/photo-people-review-modal';
import { UnifiedDropzone } from '@/modules/archive/components/publish-hub/unified-dropzone';
import { useArchiveItemWorkspace } from '@/modules/archive/components/publish-hub/use-archive-item-workspace';
import { useFilaDeEnvio } from '@/modules/archive/components/publish-hub/use-fila-de-envio';
import { escolherFotosDaNoticiaAction } from '../actions/publicacao-actions';
import { contarArquivos } from '../lib/arquivos';
import { irParaParte } from './partes-da-ficha';

const TIPOS_DE_REGISTRO = {
  foto: ['Registro geral do evento', 'Cerimônia', 'Outro'],
  video: [
    'Registro completo',
    'Trecho da cerimônia',
    'Homenagem',
    'Discurso',
    'Entrevista',
    'Retrospectiva',
    'Outro',
  ],
  audio: ['Discurso', 'Entrevista', 'Trilha institucional', 'Outro'],
  documento: [
    'Ata',
    'Convite',
    'Edital',
    'Programa',
    'Boletim',
    'Certificado',
    'Documento administrativo',
    'Outro',
  ],
} as const;

const NOME_DO_TIPO = {
  foto: 'Foto',
  video: 'Vídeo',
  audio: 'Áudio',
  documento: 'Documento',
} as const;

const CAMPO = `${ui.campo} text-sm`;
const BOTAO =
  'inline-flex min-h-9 items-center justify-center rounded-xl border border-[#e7dfca] bg-white px-3 text-sm font-bold text-[#0b1f3a] hover:border-[#c9a24a] disabled:opacity-50';

export interface ItemDaFicha {
  id: string;
  titulo: string;
  publicado: boolean;
}

export function FotosEArquivos({
  eventId,
  itens,
  noticiaId,
  fotosDaNoticia,
  podeEnviar,
}: {
  eventId: string;
  itens: ItemDaFicha[];
  /** Notícia do acontecimento; sem ela não há onde mostrar as fotos. */
  noticiaId: string | null;
  /** Endereços das fotos que já estão na notícia. */
  fotosDaNoticia: string[];
  podeEnviar: boolean;
}) {
  const router = useRouter();
  const [itemId, setItemId] = useState<string | null>(itens[0]?.id ?? null);
  const [permitirBaixar, setPermitirBaixar] = useState(false);
  const [pessoasEm, setPessoasEm] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const acervo = useArchiveItemWorkspace(itemId);
  const fila = useFilaDeEnvio({
    eventId,
    archiveItemId: itemId,
    allowDownload: permitirBaixar,
    onItemCriado: setItemId,
    onTerminou: () => {
      void acervo.refresh();
      router.refresh();
    },
  });

  // O item pode nascer do primeiro envio ou ter sido descartado em outra tela.
  useEffect(() => {
    if (!itemId && itens[0]) setItemId(itens[0].id);
  }, [itemId, itens]);

  const atual = itens.find((item) => item.id === itemId);
  const medias = acervo.summary?.medias ?? [];
  const fotos = acervo.byType('foto');
  const outros = medias.filter((media) => media.mediaType !== 'foto');
  const capa = fotos.find((foto) => foto.isCover) ?? null;
  const semPessoas = fotos.filter((foto) => foto.pessoasIdentificadas.length === 0).length;
  const podemIr = fotos.filter((foto) => foto.enderecoPublico);
  const naNoticia = (foto: ArchiveItemSummaryMedia) =>
    Boolean(foto.enderecoPublico && fotosDaNoticia.includes(foto.enderecoPublico));
  const quantasNaNoticia = podemIr.filter(naNoticia).length;
  const pendentes = fila.items.filter((item) => item.status !== 'concluido');

  async function fazer(passo: () => Promise<{ error: string | null; success?: string }>) {
    setOcupado(true);
    setAviso(null);
    const resultado = await passo().catch(() => ({ error: 'Não foi possível concluir.' }));
    setAviso(resultado.error ?? ('success' in resultado ? (resultado.success ?? null) : null));
    setOcupado(false);
    router.refresh();
  }

  const levarParaNoticia = (escolhidas: ArchiveItemSummaryMedia[]) =>
    fazer(() =>
      escolherFotosDaNoticiaAction(
        eventId,
        itemId!,
        escolhidas.map((foto) => foto.id),
      ),
    );

  async function abrirPessoas(indice: number) {
    await acervo.loadMembers();
    setPessoasEm(indice);
  }

  return (
    <div className="mt-4 flex min-w-0 flex-col gap-4">
      {itens.length > 1 ? (
        <label className="flex flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]">
          Álbum
          <select
            value={itemId ?? ''}
            onChange={(e) => setItemId(e.target.value)}
            disabled={fila.enviando}
            className={ui.campo}
          >
            {itens.map((item) => (
              <option key={item.id} value={item.id}>
                {item.titulo} ({item.publicado ? 'Publicado' : 'Rascunho'})
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {podeEnviar ? (
        <UnifiedDropzone
          onFilesSelected={fila.handleFilesSelected}
          disabled={acervo.isLoading && !fila.enviando}
        />
      ) : null}

      {pendentes.length > 0 ? (
        <ul aria-live="polite" className="m-0 flex list-none flex-col gap-2 p-0">
          {pendentes.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#e7dfca] px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold">{item.fileName}</span>
                <span className={item.error ? 'text-red-700' : 'text-[#43536b]'}>
                  {item.error ?? (item.status === 'enviando' ? 'Enviando…' : 'Na fila')}
                </span>
              </span>
              {item.status === 'erro' ? (
                <button type="button" className={BOTAO} onClick={() => fila.handleRetry(item)}>
                  Tentar de novo
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {fila.items.some((item) => item.duplicateWarning) ? (
        <p className="m-0 text-sm text-[#665008]">
          Algum arquivo enviado parece repetido. Confira antes de publicar.
        </p>
      ) : null}

      {acervo.isLoading ? <p className="m-0 text-sm text-[#43536b]">Carregando arquivos…</p> : null}
      {acervo.loadError ? (
        <p role="alert" className="m-0 text-sm text-red-700">
          Não foi possível carregar os arquivos.{' '}
          <button
            type="button"
            className="min-h-9 font-bold underline"
            onClick={() => void acervo.refresh()}
          >
            Tentar de novo
          </button>
        </p>
      ) : null}

      {medias.length > 0 ? (
        <p className="m-0 text-sm font-bold text-[#0b1f3a]">
          {contarArquivos(medias.map((media) => media.mediaType))}
          {fotos.length > 0 ? (
            <span className="font-normal text-[#43536b]">. Toque numa foto para ser a capa</span>
          ) : null}
        </p>
      ) : null}
      {fotos.length > 0 ? (
        <div className="grid !grid-cols-3 gap-2 sm:!grid-cols-4">
          {fotos.map((foto) => (
            <button
              key={foto.id}
              type="button"
              aria-pressed={foto.isCover}
              aria-label={`Usar como capa: ${foto.caption ?? foto.originalName}`}
              onClick={() => void acervo.setCover(foto)}
              className={`relative aspect-square overflow-hidden rounded-xl border-[3px] ${
                foto.isCover ? 'border-[#c9a24a]' : 'border-transparent'
              }`}
            >
              <img
                src={`/api/archive-media/${foto.id}?track=0`}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              {foto.isCover ? (
                <span className="absolute bottom-1 left-1 rounded-md bg-[#0b1f3a] px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                  Capa
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {capa ? (
        <label className="flex flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]">
          <span>
            Legenda da capa <span className="font-normal text-[#43536b]">(opcional)</span>
          </span>
          <input
            key={capa.id}
            defaultValue={capa.caption ?? ''}
            onBlur={(e) => {
              if (e.target.value !== (capa.caption ?? ''))
                void acervo.updateField(capa, { caption: e.target.value || null });
            }}
            className={ui.campo}
          />
        </label>
      ) : null}

      {fotos.length > 0 ? (
        <button
          type="button"
          onClick={() => void abrirPessoas(0)}
          className={`${ui.link} flex items-center gap-3 text-left`}
        >
          <span className="min-w-0 flex-1">
            <span className={ui.linkTitulo}>Pessoas nas fotos</span>
            <span className={ui.linkTexto}>
              {semPessoas === 0
                ? 'Todas as fotos têm pessoas marcadas'
                : `${semPessoas} ${semPessoas === 1 ? 'foto' : 'fotos'} sem ninguém marcado`}
            </span>
          </span>
          <span aria-hidden="true" className="text-xl text-[#7d6210]">
            ›
          </span>
        </button>
      ) : null}

      {podemIr.length > 0 ? (
        <div className="rounded-2xl border border-[#e7dfca] p-4">
          <p className="m-0 font-extrabold text-[#0b1f3a]">Fotos na notícia</p>
          <p className="m-0 mt-1 text-sm text-[#43536b]">
            {!noticiaId
              ? 'Escreva o relato primeiro. Depois, escolha aqui se as fotos aparecem na notícia.'
              : `${quantasNaNoticia} de ${podemIr.length}. As fotos da notícia também aparecem no Site da Loja, se ela sair lá.`}
          </p>
          {noticiaId ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {quantasNaNoticia < podemIr.length ? (
                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO}
                  onClick={() => void levarParaNoticia(podemIr)}
                >
                  Usar todas na notícia
                </button>
              ) : null}
              {quantasNaNoticia > 0 ? (
                <button
                  type="button"
                  disabled={ocupado}
                  className={BOTAO}
                  onClick={() => void levarParaNoticia([])}
                >
                  Tirar da notícia
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {outros.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {outros.map((media) => (
            <OutroArquivo
              key={media.id}
              media={media}
              onMudar={(campos) => void acervo.updateField(media, campos)}
              onExcluir={() => void acervo.remove(media)}
            />
          ))}
        </ul>
      ) : null}

      <details className="rounded-2xl border border-[#e7dfca] bg-[#fbf7ec] p-4">
        <summary className="min-h-9 cursor-pointer font-extrabold text-[#0b1f3a]">
          Mais opções
          <span className="block text-sm font-normal text-[#43536b]">
            Legendas, ordem, trazer por link, classificação, fotógrafo, etiquetas e quem pode ver
          </span>
        </summary>
        <div className="mt-4 flex min-w-0 flex-col gap-5">
          {podeEnviar ? (
            <>
              <label className="flex min-h-9 items-center gap-3 text-sm text-[#0b1f3a]">
                <input
                  type="checkbox"
                  checked={permitirBaixar}
                  onChange={(e) => setPermitirBaixar(e.target.checked)}
                  className="h-5 w-5"
                />
                Permitir baixar os próximos arquivos que eu enviar
              </label>
              <ImportFromUrlPanel onImportUrls={fila.handleUrlsSelected} />
            </>
          ) : null}

          {capa ? (
            <div>
              <p className="m-0 mb-2 text-sm font-bold text-[#0b1f3a]">Enquadramento da capa</p>
              <CoverPositionPicker
                key={capa.id}
                src={`/api/archive-media/${capa.id}?track=0`}
                alt={capa.altText ?? 'Capa do acontecimento'}
                focalX={capa.focalX}
                focalY={capa.focalY}
                onSave={async (focalX, focalY) => {
                  await acervo.updateField(capa, { focalX, focalY });
                }}
              />
            </div>
          ) : null}

          {fotos.map((foto, indice) => (
            <div key={foto.id} className="flex min-w-0 gap-3 border-t border-[#e7dfca] pt-4">
              <img
                src={`/api/archive-media/${foto.id}?track=0`}
                alt=""
                loading="lazy"
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  aria-label={`Legenda de ${foto.originalName}`}
                  placeholder="Legenda"
                  defaultValue={foto.caption ?? ''}
                  onBlur={(e) => {
                    if (e.target.value !== (foto.caption ?? ''))
                      void acervo.updateField(foto, { caption: e.target.value || null });
                  }}
                  className={CAMPO}
                />
                {acervo.memberOptions.length > 0 ? (
                  <PeoplePicker
                    selectedIds={foto.pessoasIdentificadas}
                    options={acervo.memberOptions}
                    onChange={(ids) => void acervo.updateField(foto, { pessoasIdentificadas: ids })}
                  />
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={BOTAO}
                    disabled={indice === 0}
                    onClick={() => void acervo.move(foto, -1)}
                  >
                    Antes
                  </button>
                  <button
                    type="button"
                    className={BOTAO}
                    disabled={indice === fotos.length - 1}
                    onClick={() => void acervo.move(foto, 1)}
                  >
                    Depois
                  </button>
                  <button type="button" className={BOTAO} onClick={() => void abrirPessoas(indice)}>
                    Pessoas
                  </button>
                  {noticiaId && foto.enderecoPublico ? (
                    <button
                      type="button"
                      disabled={ocupado}
                      aria-pressed={naNoticia(foto)}
                      className={BOTAO}
                      onClick={() =>
                        void levarParaNoticia(
                          podemIr.filter((f) => (f.id === foto.id ? !naNoticia(f) : naNoticia(f))),
                        )
                      }
                    >
                      {naNoticia(foto) ? '✓ Na notícia' : 'Pôr na notícia'}
                    </button>
                  ) : null}
                  <Excluir onExcluir={() => void acervo.remove(foto)} />
                </div>
              </div>
            </div>
          ))}

          {itemId && medias.length > 0 ? (
            <>
              <BatchMetadataPanel
                archiveItemId={itemId}
                targetArchiveMediaIds={medias.map((media) => media.id)}
                onApplied={() => void acervo.refresh()}
              />
              <LinkDoInstagram
                key={itemId}
                inicial={acervo.summary?.instagramUrl ?? ''}
                onSalvar={(url) =>
                  fazer(async () => {
                    const r = await setArchiveItemInstagramLinkAction(itemId, url);
                    return { error: r.error, success: 'Link salvo.' };
                  })
                }
                ocupado={ocupado}
              />
            </>
          ) : null}

          {itemId && atual && !atual.publicado ? (
            <Excluir
              rotulo="Descartar todos os arquivos deste rascunho"
              onExcluir={() =>
                void fazer(async () => {
                  const r = await deleteDraftArchiveItemAction(itemId);
                  if (r.ok) setItemId(null);
                  return { error: r.error, success: 'Rascunho enviado para a Lixeira.' };
                })
              }
            />
          ) : null}
        </div>
      </details>

      {acervo.error ? (
        <p role="alert" className="m-0 text-sm font-bold text-red-700">
          {acervo.error}
        </p>
      ) : null}
      {aviso ? (
        <p role="status" className="m-0 text-sm font-bold text-[#0b1f3a]">
          {aviso}
        </p>
      ) : null}

      <button
        type="button"
        disabled={fila.enviando}
        onClick={() => irParaParte('onde-sai')}
        className={`${ui.primario} w-full disabled:opacity-60 sm:w-fit lg:hidden`}
      >
        {fila.enviando ? 'Aguarde o envio…' : 'Escolher onde sai'}
      </button>

      {pessoasEm !== null ? (
        <PhotoPeopleReviewModal
          photos={fotos}
          activeIndex={pessoasEm}
          memberOptions={acervo.memberOptions}
          onIndexChange={setPessoasEm}
          onPeopleChange={async (media, ids) => {
            await acervo.updateField(media, { pessoasIdentificadas: ids });
          }}
          onClose={() => setPessoasEm(null)}
        />
      ) : null}
    </div>
  );
}

function OutroArquivo({
  media,
  onMudar,
  onExcluir,
}: {
  media: ArchiveItemSummaryMedia;
  onMudar: (campos: {
    caption?: string | null;
    role?: string | null;
    documentType?: string | null;
    isFeatured?: boolean;
  }) => void;
  onExcluir: () => void;
}) {
  const documento = media.mediaType === 'documento';
  const valor = (documento ? media.documentType : media.role) ?? '';
  const opcoes: readonly string[] = TIPOS_DE_REGISTRO[media.mediaType];
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[#e7dfca] p-3">
      <span className="text-sm font-bold text-[#0b1f3a] [overflow-wrap:anywhere]">
        {NOME_DO_TIPO[media.mediaType]}: {media.originalName}
      </span>
      <select
        aria-label={`Classificação de ${media.originalName}`}
        value={valor}
        onChange={(e) =>
          onMudar(
            documento ? { documentType: e.target.value || null } : { role: e.target.value || null },
          )
        }
        className={CAMPO}
      >
        <option value="">Classificar</option>
        {valor && !opcoes.includes(valor) ? <option value={valor}>{valor}</option> : null}
        {opcoes.map((opcao) => (
          <option key={opcao}>{opcao}</option>
        ))}
      </select>
      <input
        aria-label={`Descrição de ${media.originalName}`}
        placeholder="Descrição"
        defaultValue={media.caption ?? ''}
        onBlur={(e) => {
          if (e.target.value !== (media.caption ?? ''))
            onMudar({ caption: e.target.value || null });
        }}
        className={CAMPO}
      />
      <div className="flex flex-wrap gap-2">
        {media.mediaType === 'video' ? (
          <button
            type="button"
            aria-pressed={media.isFeatured}
            className={BOTAO}
            onClick={() => onMudar({ isFeatured: !media.isFeatured })}
          >
            {media.isFeatured ? '✓ Destaque' : 'Destacar'}
          </button>
        ) : null}
        <Excluir onExcluir={onExcluir} />
      </div>
    </li>
  );
}

/** Pede a confirmação no próprio botão, sem janela do navegador. */
function Excluir({ onExcluir, rotulo = 'Excluir' }: { onExcluir: () => void; rotulo?: string }) {
  const [confirmar, setConfirmar] = useState(false);
  return (
    <button
      type="button"
      className={`${BOTAO} w-fit ${confirmar ? '!border-red-700 !text-red-700' : ''}`}
      onBlur={() => setConfirmar(false)}
      onClick={() => {
        if (confirmar) onExcluir();
        setConfirmar(!confirmar);
      }}
    >
      {confirmar ? 'Toque de novo para confirmar' : rotulo}
    </button>
  );
}

function LinkDoInstagram({
  inicial,
  onSalvar,
  ocupado,
}: {
  inicial: string;
  onSalvar: (url: string) => void;
  ocupado: boolean;
}) {
  const [url, setUrl] = useState(inicial);
  return (
    <label className="flex flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]">
      Link da publicação no Instagram
      <span className="flex flex-wrap gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://instagram.com/p/..."
          className={`${CAMPO} flex-1`}
        />
        <button type="button" disabled={ocupado} className={BOTAO} onClick={() => onSalvar(url)}>
          Salvar
        </button>
      </span>
      <span className="text-xs font-normal text-[#43536b]">
        Só registra onde também saiu. Nada é postado sozinho.
      </span>
    </label>
  );
}
