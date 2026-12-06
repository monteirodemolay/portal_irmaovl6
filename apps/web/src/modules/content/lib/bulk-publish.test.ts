import { describe, expect, it } from 'vitest';
import { BULK_PUBLISH_LIMIT, pickBulkIds, summarizeBulkPublish } from './bulk-publish';

const noun = { singular: 'aviso', plural: 'avisos' };

describe('publicação em lote', () => {
  it('pickBulkIds tira repetidos e vazios e limita o lote', () => {
    expect(pickBulkIds(['a', 'a', ' ', 'b', new File([], 'x')])).toEqual(['a', 'b']);
    const many = Array.from({ length: BULK_PUBLISH_LIMIT + 10 }, (_, i) => `id${i}`);
    expect(pickBulkIds(many)).toHaveLength(BULK_PUBLISH_LIMIT);
  });

  it('pede para marcar quando nada foi marcado', () => {
    expect(summarizeBulkPublish([], noun)).toEqual({
      message: 'Marque ao menos um rascunho para publicar.',
      failed: true,
    });
  });

  it('todos publicados', () => {
    expect(
      summarizeBulkPublish(
        [
          { id: 'a', reason: null },
          { id: 'b', reason: null },
        ],
        noun,
      ),
    ).toEqual({ message: '2 avisos publicados.', failed: false });
    expect(summarizeBulkPublish([{ id: 'a', reason: null }], noun).message).toBe(
      '1 aviso publicado.',
    );
  });

  it('mistura de sucesso e falha explica o motivo', () => {
    const result = summarizeBulkPublish(
      [
        { id: 'a', reason: null },
        { id: 'b', reason: 'falta escolher a notificação' },
      ],
      noun,
    );
    expect(result.failed).toBe(false);
    expect(result.message).toBe(
      '1 aviso publicado. 1 não foi publicado: falta escolher a notificação.',
    );
  });

  it('nenhum publicado conta como falha', () => {
    expect(summarizeBulkPublish([{ id: 'a', reason: 'erro' }], noun).failed).toBe(true);
  });
});
