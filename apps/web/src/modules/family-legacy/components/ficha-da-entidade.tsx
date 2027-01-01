'use client';

import { useActionState, useEffect, useState, type ReactNode } from 'react';
import {
  PARAMASONIC_ENTITY_STATUS_LABELS,
  PARAMASONIC_ENTITY_STATUSES,
  type ParamasonicEntityStatus,
} from '@vl6/shared';
import type { ParamasonicEntitySitePage } from '@vl6/domain';
import { PenLine } from '@vl6/ui';
import Link from '@/components/link';
import { PublicationStatusBadge } from '@/components/admin/publication-status-badge';
import { gestaoUi } from '@/components/gestao-ui';
import {
  updateParamasonicEntityAction,
  updateParamasonicEntitySitePageAction,
  type FichaDaEntidadeState,
} from '../actions/paramasonic-entity-actions';

const VAZIO: FichaDaEntidadeState = { error: null };

function Campo({
  rotulo,
  ajuda,
  children,
}: {
  rotulo: string;
  ajuda?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-bold text-[#0b1f3a]">{rotulo}</span>
      {children}
      {ajuda && <span className="text-sm text-[#43536b]">{ajuda}</span>}
    </label>
  );
}

function Parte({
  titulo,
  editando,
  aoEditar,
  children,
}: {
  titulo: string;
  editando: boolean;
  /** Ausente: quem vê não pode editar. */
  aoEditar?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={gestaoUi.cartao}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={gestaoUi.subtitulo}>{titulo}</h2>
        {aoEditar && !editando && (
          <button
            type="button"
            onClick={aoEditar}
            aria-label={`Editar ${titulo}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e7dfca] bg-white text-[#0b1f3a] hover:border-[#c9a24a]"
          >
            <PenLine size={18} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold text-[#0b1f3a]">{rotulo}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-[#43536b] [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

function Erro({ children }: { children: string }) {
  return (
    <p role="alert" className="text-sm font-bold text-red-700">
      {children}
    </p>
  );
}

export interface DadosDaEntidade {
  id: string;
  name: string;
  shortName: string;
  unitNumber: string | null;
  parentUnitName: string;
  situacao: ParamasonicEntityStatus;
}

/** Dados da entidade, com a canetinha que abre a edição no próprio lugar. */
export function DadosDaEntidadeCard({
  entidade,
  podeEditar,
}: {
  entidade: DadosDaEntidade;
  podeEditar: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [campos, setCampos] = useState(entidade);
  const [state, action, pendente] = useActionState(
    updateParamasonicEntityAction.bind(null, entidade.id),
    VAZIO,
  );
  useEffect(() => {
    if (state.salvoEm) setEditando(false);
  }, [state.salvoEm]);
  const muda = (campo: keyof DadosDaEntidade) => (e: { target: { value: string } }) =>
    setCampos((c) => ({ ...c, [campo]: e.target.value }));

  return (
    <Parte
      titulo="Dados da entidade"
      editando={editando}
      aoEditar={
        podeEditar
          ? () => {
              setCampos(entidade);
              setEditando(true);
            }
          : undefined
      }
    >
      {editando ? (
        <form action={action} className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome oficial">
            <input
              name="name"
              required
              value={campos.name}
              onChange={muda('name')}
              className={gestaoUi.campo}
            />
          </Campo>
          <Campo rotulo="Nome curto">
            <input
              name="shortName"
              required
              value={campos.shortName}
              onChange={muda('shortName')}
              className={gestaoUi.campo}
            />
          </Campo>
          <Campo rotulo="Número">
            <input
              name="unitNumber"
              value={campos.unitNumber ?? ''}
              onChange={muda('unitNumber')}
              className={gestaoUi.campo}
            />
          </Campo>
          <Campo rotulo="Situação">
            <select
              name="situacao"
              value={campos.situacao}
              onChange={muda('situacao')}
              className={gestaoUi.campo}
            >
              {PARAMASONIC_ENTITY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {PARAMASONIC_ENTITY_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Campo>
          <div className="sm:col-span-2">
            <Campo rotulo="Entidade responsável">
              <input
                name="parentUnitName"
                required
                value={campos.parentUnitName}
                onChange={muda('parentUnitName')}
                className={gestaoUi.campo}
              />
            </Campo>
          </div>
          {state.error && <Erro>{state.error}</Erro>}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={pendente} className={gestaoUi.primario}>
              {pendente ? 'Salvando...' : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={() => setEditando(false)}
              className={gestaoUi.secundario}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-2">
          <Linha rotulo="Nome oficial">{entidade.name}</Linha>
          <Linha rotulo="Nome curto">{entidade.shortName}</Linha>
          <Linha rotulo="Número">{entidade.unitNumber ?? 'Não informado'}</Linha>
          <Linha rotulo="Entidade responsável">{entidade.parentUnitName}</Linha>
        </dl>
      )}
    </Parte>
  );
}

/** Página da entidade no Site: brasão, chamada, texto e Instagram. */
export function PaginaNoSiteCard({
  entityId,
  nomeDaEntidade,
  brasaoUrl,
  pagina,
  podeEditar,
}: {
  entityId: string;
  nomeDaEntidade: string;
  brasaoUrl: string | null;
  pagina: ParamasonicEntitySitePage | null;
  podeEditar: boolean;
}) {
  const inicial = {
    titulo: pagina?.titulo ?? nomeDaEntidade,
    chamada: pagina?.chamada ?? '',
    texto: pagina?.texto ?? '',
    instagram: pagina?.instagram ? `@${pagina.instagram}` : '',
  };
  const [editando, setEditando] = useState(false);
  const [campos, setCampos] = useState(inicial);
  const [state, action, pendente] = useActionState(
    updateParamasonicEntitySitePageAction.bind(null, entityId),
    VAZIO,
  );
  useEffect(() => {
    if (state.salvoEm) setEditando(false);
  }, [state.salvoEm]);
  const muda = (campo: keyof typeof inicial) => (e: { target: { value: string } }) =>
    setCampos((c) => ({ ...c, [campo]: e.target.value }));
  const abrir = () => {
    setCampos(inicial);
    setEditando(true);
  };
  const noAr = pagina?.situacao === 'publicado';

  return (
    <Parte
      titulo="Página no Site"
      editando={editando}
      aoEditar={podeEditar && pagina ? abrir : undefined}
    >
      {editando ? (
        <form action={action} className="flex flex-col gap-4">
          <Campo
            rotulo="Brasão"
            ajuda="JPG, PNG, WEBP ou SVG, até 8 MB. Sem escolher arquivo, continua o atual."
          >
            <input
              type="file"
              name="brasao"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              className="w-full min-w-0 text-sm"
            />
          </Campo>
          <Campo rotulo="Nome no Site">
            <input
              name="titulo"
              required
              maxLength={80}
              value={campos.titulo}
              onChange={muda('titulo')}
              className={gestaoUi.campo}
            />
          </Campo>
          <Campo
            rotulo="Chamada"
            ajuda="Uma frase. Aparece na página inicial, na lista e no alto da página."
          >
            <textarea
              name="chamada"
              rows={2}
              maxLength={200}
              value={campos.chamada}
              onChange={muda('chamada')}
              className={`${gestaoUi.campo} py-3`}
            />
          </Campo>
          <Campo
            rotulo="Texto"
            ajuda="Deixe uma linha em branco entre os parágrafos. Não cite nomes de menores de idade: a página é aberta a todos."
          >
            <textarea
              name="texto"
              rows={9}
              maxLength={6000}
              value={campos.texto}
              onChange={muda('texto')}
              className={`${gestaoUi.campo} py-3`}
            />
          </Campo>
          <Campo rotulo="Instagram" ajuda="Opcional. Vazio, o botão não aparece no Site.">
            <input
              name="instagram"
              placeholder="@usuario"
              autoCapitalize="none"
              value={campos.instagram}
              onChange={muda('instagram')}
              className={gestaoUi.campo}
            />
          </Campo>
          {state.error && <Erro>{state.error}</Erro>}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              name="situacaoPagina"
              value="publicado"
              disabled={pendente}
              className={gestaoUi.primario}
            >
              {pendente ? 'Salvando...' : 'Salvar e publicar'}
            </button>
            <button
              type="submit"
              name="situacaoPagina"
              value="rascunho"
              disabled={pendente}
              className={gestaoUi.secundario}
            >
              Salvar como rascunho
            </button>
            {noAr && (
              <button
                type="submit"
                name="situacaoPagina"
                value="encerrado"
                disabled={pendente}
                className={gestaoUi.secundario}
              >
                Encerrar página
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditando(false)}
              className={gestaoUi.secundario}
            >
              Cancelar
            </button>
          </div>
          {noAr && (
            <p className="text-sm text-[#43536b]">
              Como rascunho ou encerrada, a página sai do Site até ser publicada de novo.
            </p>
          )}
        </form>
      ) : pagina ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            {brasaoUrl && (
              <img
                src={brasaoUrl}
                alt={`Brasão de ${pagina.titulo}`}
                className="h-20 w-20 shrink-0 object-contain"
              />
            )}
            <PublicationStatusBadge state={pagina.situacao} />
          </div>
          <dl className="flex flex-col gap-4">
            {!brasaoUrl && <Linha rotulo="Brasão">Não enviado. A página aparece sem ele.</Linha>}
            <Linha rotulo="Nome no Site">{pagina.titulo}</Linha>
            <Linha rotulo="Chamada">{pagina.chamada || 'Não preenchida'}</Linha>
            <Linha rotulo="Texto">{pagina.texto || 'Não preenchido'}</Linha>
            <Linha rotulo="Instagram">
              {pagina.instagram
                ? `@${pagina.instagram}`
                : 'Não informado. O botão não aparece no Site.'}
            </Linha>
            <Linha rotulo="Próximos eventos">
              Vêm da Agenda: eventos públicos ligados a esta entidade.
            </Linha>
          </dl>
          {noAr && (
            <Link
              href={`/inicio/paramaconicas/${pagina.slug}`}
              className={`${gestaoUi.secundario} w-fit`}
            >
              Ver no Site
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p className={gestaoUi.texto}>Esta entidade ainda não tem página no Site.</p>
          {podeEditar && (
            <button type="button" onClick={abrir} className={gestaoUi.primario}>
              Criar página
            </button>
          )}
        </div>
      )}
    </Parte>
  );
}
