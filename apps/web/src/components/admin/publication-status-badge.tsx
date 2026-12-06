import { Badge } from '@vl6/ui';
import {
  PUBLICATION_STATE_LABEL,
  type PublicationState,
} from '@/modules/admin/lib/publication-status';

const VARIANT = {
  rascunho: 'outline',
  publicado: 'success',
  encerrado: 'default',
} as const;

/** Mesma etiqueta de situação em todas as listas do painel. */
export function PublicationStatusBadge({ state }: { state: PublicationState }) {
  return <Badge variant={VARIANT[state]}>{PUBLICATION_STATE_LABEL[state]}</Badge>;
}
