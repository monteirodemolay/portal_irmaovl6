import Link from '@/components/link';
import type { ServerContainer } from '@vl6/infra';
import type { CurrentSession } from '@/lib/auth/get-current-session';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import type { NoConstelacao, TipoLigacao } from '@/modules/constelacao/lib/grafo-constelacao';
import { FotoIrmao } from '../../foto-irmao';

export const CONSTELACAO_BASE = `${MEMORIA_BASE}/constelacao`;

export const COR_LIGACAO: Record<TipoLigacao, string> = {
  familia: '#a07d1c',
  padrinhos: '#0b1f3a',
  gestoes: '#3f6596',
  cerimonias: '#7a5a12',
};

/** Cadastro de Irmão do próprio login, para "Começar por mim". */
export async function meuMemberId(
  container: ServerContainer,
  session: CurrentSession,
): Promise<string | null> {
  const tenantId = session.authContext.tenantId;
  const m =
    (await container.repositories.member
      .findByUserId(tenantId, session.user.id)
      .catch(() => null)) ??
    (await container.repositories.member
      .findByUserId(tenantId, session.authContext.uid)
      .catch(() => null));
  return m?.id ?? null;
}

/** Endereço ao tocar em um nó: pessoa vai ao centro; gestão e evento abrem a Memória. */
export function hrefDoNo(no: NoConstelacao, trilha: string[]): string {
  if (no.tipo === 'gestao') return `${MEMORIA_BASE}/gestoes/${no.id}`;
  if (no.tipo === 'evento') return `${MEMORIA_BASE}/fotos/${no.id}`;
  const q = new URLSearchParams({ centro: no.key });
  if (trilha.length) q.set('trilha', trilha.join(','));
  return `${CONSTELACAO_BASE}/ligacoes?${q.toString()}`;
}

export function VoltarConstelacao() {
  return (
    <Link href={CONSTELACAO_BASE} className="text-sm font-extrabold text-[#8a6d12] hover:underline">
      Constelação
    </Link>
  );
}

export function AvatarNo({ no }: { no: NoConstelacao }) {
  if (no.tipo === 'member' || no.tipo === 'familyPerson') {
    return <FotoIrmao fotoUrl={no.fotoUrl} nome={no.nome} tamanho="pequena" />;
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f7f1df] text-xs font-extrabold text-[#8a6d12]">
      {no.tipo === 'gestao' ? 'G' : 'E'}
    </span>
  );
}
