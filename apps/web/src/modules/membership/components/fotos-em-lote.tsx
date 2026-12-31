'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { gestaoUi } from '@/components/gestao-ui';
import { fotoEmTamanhoDeTela } from '@/modules/public-home/lib/foto-em-tamanho-de-tela';
import { gravarFotoDoPerfilAction } from '../actions/fotos-em-lote-actions';
import { casarFoto, nomeDoArquivo, type IrmaoParaFoto } from '../lib/casar-fotos';

const TIPOS: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const LIMITE_BYTES = 5 * 1024 * 1024;

interface FotoNova {
  chave: string;
  nome: string;
  arquivo: File;
  previa: string;
  irmaoId: string;
  sugestoes: string[];
  /** null: segue a regra (marca quem está sem foto). */
  escolha: boolean | null;
  situacao: 'pendente' | 'gravando' | 'gravada' | 'erro';
  erro?: string;
}

const extensao = (nome: string) => nome.split('.').pop()?.toLowerCase() ?? '';

/** Fotos escolhidas, abrindo os .zip no próprio aparelho. */
async function abrirArquivos(escolhidos: File[]): Promise<{ fotos: File[]; recusados: string[] }> {
  const fotos: File[] = [];
  const recusados: string[] = [];
  const receber = (arquivo: File) =>
    TIPOS[extensao(arquivo.name)] && arquivo.size <= LIMITE_BYTES
      ? fotos.push(arquivo)
      : recusados.push(arquivo.name);

  for (const arquivo of escolhidos) {
    if (extensao(arquivo.name) !== 'zip') {
      receber(arquivo);
      continue;
    }
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(arquivo);
      for (const item of Object.values(zip.files)) {
        const nome = item.name.split('/').pop() ?? '';
        if (item.dir || !nome || nome.startsWith('.') || item.name.startsWith('__MACOSX')) continue;
        const tipo = TIPOS[extensao(nome)];
        if (!tipo) recusados.push(nome);
        else receber(new File([await item.async('blob')], nome, { type: tipo }));
      }
    } catch {
      recusados.push(arquivo.name);
    }
  }
  return { fotos, recusados };
}

/** Foto atual do cadastro, avisando quando o arquivo dela não abre mais. */
function FotoAtual({ irmao, aoFalhar }: { irmao: IrmaoParaFoto; aoFalhar: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) aoFalhar();
  }, [aoFalhar]);
  return (
    <img
      ref={ref}
      src={fotoEmTamanhoDeTela(irmao.fotoUrl!, 240)}
      alt={`Foto atual de ${irmao.nome}`}
      onError={aoFalhar}
      className="h-24 w-[86px] shrink-0 rounded-xl object-cover object-top"
    />
  );
}

export function FotosEmLote({ irmaos }: { irmaos: IrmaoParaFoto[] }) {
  const [fotos, setFotos] = useState<FotoNova[]>([]);
  const [recusados, setRecusados] = useState<string[]>([]);
  const [quebradas, setQuebradas] = useState<Set<string>>(new Set());
  const [ocupado, setOcupado] = useState<'abrindo' | 'gravando' | null>(null);
  const porId = useMemo(() => new Map(irmaos.map((irmao) => [irmao.id, irmao])), [irmaos]);

  const repetidos = useMemo(() => {
    const vistos = new Map<string, number>();
    for (const foto of fotos)
      if (foto.irmaoId) vistos.set(foto.irmaoId, (vistos.get(foto.irmaoId) ?? 0) + 1);
    return new Set([...vistos].filter(([, vezes]) => vezes > 1).map(([id]) => id));
  }, [fotos]);

  const temFoto = (irmaoId: string) =>
    Boolean(porId.get(irmaoId)?.fotoUrl) && !quebradas.has(irmaoId);
  const marcada = (foto: FotoNova) =>
    Boolean(foto.irmaoId) &&
    !repetidos.has(foto.irmaoId) &&
    (foto.escolha ?? !temFoto(foto.irmaoId));
  const aGravar = fotos.filter((foto) => foto.situacao !== 'gravada' && marcada(foto));
  const gravadas = fotos.filter((foto) => foto.situacao === 'gravada').length;

  /** Primeiro as que vão ser gravadas, depois as sem nome, por fim quem já tem foto. */
  const ordem = (foto: FotoNova) => (!foto.irmaoId ? 1 : temFoto(foto.irmaoId) ? 2 : 0);

  const mudar = (chave: string, mudanca: Partial<FotoNova>) =>
    setFotos((atuais) =>
      atuais.map((foto) => (foto.chave === chave ? { ...foto, ...mudanca } : foto)),
    );

  async function escolher(lista: FileList | null) {
    if (!lista?.length) return;
    setOcupado('abrindo');
    const aberto = await abrirArquivos([...lista]);
    fotos.forEach((foto) => URL.revokeObjectURL(foto.previa));
    setRecusados(aberto.recusados);
    setFotos(
      aberto.fotos
        .map((arquivo, posicao): FotoNova => {
          const { irmaoId, sugestoes } = casarFoto(arquivo.name, irmaos);
          return {
            chave: `${posicao}-${arquivo.name}`,
            nome: nomeDoArquivo(arquivo.name),
            arquivo,
            previa: URL.createObjectURL(arquivo),
            irmaoId: irmaoId ?? '',
            sugestoes,
            escolha: null,
            situacao: 'pendente',
          };
        })
        .sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, 'pt-BR')),
    );
    setOcupado(null);
  }

  async function gravar() {
    setOcupado('gravando');
    // Uma por vez, para o Irmão acompanhar e uma falha não derrubar as outras.
    for (const foto of aGravar) {
      mudar(foto.chave, { situacao: 'gravando', erro: undefined });
      const dados = new FormData();
      dados.set('foto', foto.arquivo);
      try {
        const { error } = await gravarFotoDoPerfilAction(foto.irmaoId, dados);
        mudar(
          foto.chave,
          error ? { situacao: 'erro', erro: error } : { situacao: 'gravada', escolha: false },
        );
      } catch {
        mudar(foto.chave, { situacao: 'erro', erro: 'A gravação falhou. Tente de novo.' });
      }
    }
    setOcupado(null);
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <label className={`${gestaoUi.cartao} flex cursor-pointer flex-col gap-3`}>
        <span className={gestaoUi.subtitulo}>Escolher as fotos</span>
        <input
          type="file"
          multiple
          accept=".zip,application/zip,image/jpeg,image/png,image/webp"
          disabled={ocupado !== null}
          onChange={(evento) => void escolher(evento.target.files)}
          className="block w-full min-w-0 text-[15px]"
        />
        <span className={gestaoUi.texto}>Fotos em JPG, PNG ou WEBP de até 5 MB cada.</span>
      </label>

      <p role="status" className={fotos.length || ocupado ? gestaoUi.texto : 'sr-only'}>
        {ocupado === 'abrindo'
          ? 'Abrindo as fotos...'
          : fotos.length
            ? `${fotos.length} fotos, ${aGravar.length} para gravar, ${gravadas} gravadas.`
            : ''}
      </p>
      {recusados.length > 0 ? (
        <p role="alert" className="text-[15px] text-[#8a1f1f]">
          Não foi possível usar: {recusados.join(', ')}.
        </p>
      ) : null}

      {fotos.length > 0 ? (
        <>
          <ul className="m-0 grid min-w-0 list-none gap-4 p-0 md:grid-cols-2">
            {fotos.map((foto) => {
              const irmao = porId.get(foto.irmaoId);
              const jaTem = irmao ? temFoto(irmao.id) : false;
              const travada = ocupado !== null || foto.situacao === 'gravada';
              return (
                <li key={foto.chave} className={`${gestaoUi.cartao} flex flex-col gap-3`}>
                  <div className="flex min-w-0 gap-4">
                    <img
                      src={foto.previa}
                      alt={`Foto nova: ${foto.nome}`}
                      className="h-[134px] w-[120px] shrink-0 rounded-xl object-cover object-top"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <p className={gestaoUi.linkTitulo}>{irmao?.nome ?? foto.nome}</p>
                      {foto.situacao === 'gravada' ? (
                        <p className="text-sm font-bold text-[#1f6b3a]">Gravada no perfil</p>
                      ) : !irmao ? (
                        <p className="text-sm text-[#8a1f1f]">
                          Nome não encontrado, ou repetido, no cadastro. Escolha o Irmão.
                        </p>
                      ) : repetidos.has(irmao.id) ? (
                        <p className="text-sm text-[#8a1f1f]">
                          Há mais de uma foto para este Irmão. Deixe só uma.
                        </p>
                      ) : jaTem ? (
                        <div className="flex items-end gap-2">
                          <FotoAtual
                            key={irmao.id}
                            irmao={irmao}
                            aoFalhar={() => setQuebradas((atuais) => new Set(atuais).add(irmao.id))}
                          />
                          <p className="text-sm text-[#43536b]">Já tem esta foto no perfil</p>
                        </div>
                      ) : (
                        <p className="text-sm text-[#43536b]">Sem foto no perfil</p>
                      )}
                      {foto.erro ? (
                        <p role="alert" className="text-sm text-[#8a1f1f]">
                          {foto.erro}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {foto.situacao !== 'gravada' ? (
                    <>
                      <select
                        aria-label={`Irmão da foto ${foto.nome}`}
                        value={foto.irmaoId}
                        disabled={travada}
                        onChange={(evento) =>
                          mudar(foto.chave, { irmaoId: evento.target.value, escolha: null })
                        }
                        className={gestaoUi.campo}
                      >
                        <option value="">Não usar esta foto</option>
                        {foto.sugestoes.length > 0 ? (
                          <optgroup label="Nomes parecidos">
                            {foto.sugestoes.map((id) => (
                              <option key={id} value={id}>
                                {porId.get(id)?.nome}
                              </option>
                            ))}
                          </optgroup>
                        ) : null}
                        <optgroup label="Todos os Irmãos">
                          {irmaos
                            .filter((item) => !foto.sugestoes.includes(item.id))
                            .map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nome}
                              </option>
                            ))}
                        </optgroup>
                      </select>
                      {irmao && !repetidos.has(irmao.id) ? (
                        <label className="flex min-h-11 items-center gap-3 text-[15px] font-bold text-[#0b1f3a]">
                          <input
                            type="checkbox"
                            checked={marcada(foto)}
                            disabled={travada}
                            onChange={(evento) =>
                              mudar(foto.chave, { escolha: evento.target.checked })
                            }
                            className="size-5"
                          />
                          {foto.situacao === 'gravando'
                            ? 'Gravando...'
                            : jaTem
                              ? 'Trocar pela foto nova'
                              : 'Gravar no perfil'}
                        </label>
                      ) : null}
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="sticky bottom-3 z-10">
            <button
              type="button"
              disabled={ocupado !== null || aGravar.length === 0}
              onClick={() => void gravar()}
              className={`${gestaoUi.primario} w-full disabled:opacity-60 sm:w-auto`}
            >
              {ocupado === 'gravando'
                ? `Gravando, faltam ${aGravar.length}...`
                : aGravar.length === 1
                  ? 'Gravar 1 foto'
                  : `Gravar ${aGravar.length} fotos`}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
