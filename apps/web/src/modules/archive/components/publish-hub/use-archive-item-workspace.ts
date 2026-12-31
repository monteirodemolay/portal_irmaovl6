import { useCallback, useEffect, useState } from 'react';
import {
  loadArchiveItemSummaryAction,
  loadMemberPickerOptionsAction,
  reorderArchiveMediaAction,
  setArchiveItemCoverAction,
  softDeleteArchiveMediaAction,
  updateArchiveMediaFieldsAction,
  type ArchiveItemSummary,
  type ArchiveItemSummaryMedia,
  type MemberPickerOption,
} from '../../actions/publish-hub-actions';

/**
 * Arquivos de um item do Acervo e o que se pode mudar neles: ordem, capa,
 * legenda, pessoas e exclusão. Sem item (nada enviado ainda), fica vazio.
 */
export function useArchiveItemWorkspace(archiveItemId: string | null) {
  const [summary, setSummary] = useState<ArchiveItemSummary | null>(null);
  const [memberOptions, setMemberOptions] = useState<MemberPickerOption[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(archiveItemId));
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!archiveItemId) {
      setSummary(null);
      return;
    }
    const next = await loadArchiveItemSummaryAction(archiveItemId);
    setSummary(next);
    setLoadError(next === null);
  }, [archiveItemId]);

  useEffect(() => {
    if (!archiveItemId) return;
    setIsLoading(true);
    refresh()
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  }, [archiveItemId, refresh]);

  /** Lista de Irmãos, buscada só quando alguém vai marcar pessoas. */
  async function loadMembers() {
    if (memberOptions.length === 0) setMemberOptions(await loadMemberPickerOptionsAction());
  }

  function byType(type: ArchiveItemSummaryMedia['mediaType']) {
    return summary?.medias.filter((m) => m.mediaType === type) ?? [];
  }

  async function aplicar(
    passo: Promise<{ ok: boolean; error: string | null }>,
    falha: string,
  ): Promise<boolean> {
    setError(null);
    const result = await passo.catch(() => ({ ok: false, error: null }));
    if (!result.ok) {
      setError(result.error ?? falha);
      return false;
    }
    await refresh();
    return true;
  }

  const updateField = (
    media: ArchiveItemSummaryMedia,
    fields: Parameters<typeof updateArchiveMediaFieldsAction>[2],
  ) =>
    aplicar(
      updateArchiveMediaFieldsAction(archiveItemId!, media.id, fields),
      'Não foi possível salvar.',
    );

  const setCover = (media: ArchiveItemSummaryMedia) =>
    aplicar(
      setArchiveItemCoverAction(archiveItemId!, media.id),
      'Não foi possível definir a capa.',
    );

  const remove = (media: ArchiveItemSummaryMedia) =>
    aplicar(softDeleteArchiveMediaAction(media.id), 'Não foi possível excluir.');

  /** Troca a foto de lugar com a vizinha; os outros arquivos ficam no fim. */
  async function move(media: ArchiveItemSummaryMedia, passo: -1 | 1) {
    if (!summary) return;
    const ids = byType('foto').map((m) => m.id);
    const from = ids.indexOf(media.id);
    const to = from + passo;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    await aplicar(
      reorderArchiveMediaAction(archiveItemId!, [
        ...ids,
        ...summary.medias.filter((m) => m.mediaType !== 'foto').map((m) => m.id),
      ]),
      'Não foi possível mudar a ordem.',
    );
  }

  return {
    summary,
    memberOptions,
    loadMembers,
    isLoading,
    loadError,
    error,
    byType,
    updateField,
    setCover,
    remove,
    move,
    refresh,
  };
}
