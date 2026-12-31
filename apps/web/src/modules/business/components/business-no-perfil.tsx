import Link from '@/components/link';
import {
  ACTIVITY_ROLE_LABELS,
  AVAILABILITY_LABELS,
  atendeSus,
  canSeeAvailability,
  isActiveActivity,
  professionalLine,
} from '@vl6/domain';
import { getBusinessSnapshot, getIrmaosResumo } from '@/lib/business/snapshot';
import { LogoPagina } from './pieces';
import { etiqueta, etiquetaAzul } from './ui';

/**
 * Bloco do VL6 Business no perfil do Irmão: mesma fonte do Business
 * (profissão, atividades, currículo e disponibilidade), com link para
 * conversar e editar lá. "Aposentado · Engenheiro Agrônomo".
 */
export async function BusinessNoPerfil({
  tenantId,
  memberId,
  proprio,
  viewerMemberId,
  paginasMostradas = [],
  administra = false,
}: {
  tenantId: string;
  memberId: string;
  proprio: boolean;
  viewerMemberId?: string | null;
  /** Páginas que o perfil já mostra em "Onde trabalhou". */
  paginasMostradas?: string[];
  /** Administração vendo o perfil de outro Irmão: ganha o caminho para corrigir. */
  administra?: boolean;
}) {
  let snap;
  let irmaos;
  try {
    [snap, irmaos] = await Promise.all([getBusinessSnapshot(tenantId), getIrmaosResumo(tenantId)]);
  } catch {
    return null;
  }
  const irmao = irmaos.find((i) => i.id === memberId);
  const paginas = new Map(snap.pages.filter((p) => p.deletedAt === null).map((p) => [p.id, p]));
  const atividades = snap.activities.filter((a) => a.memberId === memberId && isActiveActivity(a));
  // O que o perfil já mostra não se repete; atendimento pelo SUS só existe aqui.
  const aMostrar = atividades.filter(
    (a) => !a.pageId || !paginasMostradas.includes(a.pageId) || atendeSus(a),
  );
  const curriculo = snap.resumes.find(
    (r) => r.ownerMemberId === memberId && r.tipo === 'irmao' && r.deletedAt === null,
  );
  const publicaVagas = snap.jobs.some((j) => j.publicadaPorMemberId === viewerMemberId);
  const linha = professionalLine(
    irmao?.profissao ?? null,
    irmao?.situacaoProfissional,
    atividades.map((a) => ({
      como: a.como,
      ocupacao: a.funcao ?? a.ocupacao,
      pageNome: a.pageId ? (paginas.get(a.pageId)?.nome ?? null) : null,
    })),
  );
  if (!linha && atividades.length === 0 && !curriculo && !proprio && !administra) return null;

  return (
    <div className="grid min-w-0 gap-3">
      {linha && linha !== irmao?.profissao && (
        <p className="text-[15px] font-bold text-[#0b1f3a]">{linha}</p>
      )}
      {curriculo && canSeeAvailability(curriculo, publicaVagas || proprio) && (
        <span className={`${etiqueta} w-fit`}>
          {AVAILABILITY_LABELS[curriculo.disponibilidade]}
        </span>
      )}
      {aMostrar.length > 0 && (
        <ul className="m-0 grid min-w-0 list-none gap-2 p-0">
          {aMostrar.map((a) => {
            const p = a.pageId ? paginas.get(a.pageId) : null;
            return (
              <li
                key={a.id}
                className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f7f1df] p-3"
              >
                {p && <LogoPagina page={p} tamanho={40} />}
                <div className="min-w-0">
                  {p ? (
                    <Link
                      href={`/business/${p.id}`}
                      className="break-words font-extrabold text-[#0b1f3a] underline"
                    >
                      {p.nome}
                    </Link>
                  ) : (
                    <b className="text-[#0b1f3a]">{a.ocupacao}</b>
                  )}
                  <p className="text-sm text-[#43536b]">
                    {[a.funcao ?? a.ocupacao, ACTIVITY_ROLE_LABELS[a.como]].join(' · ')}
                  </p>
                  {atendeSus(a) && <span className={etiquetaAzul}>Atende pelo SUS</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {curriculo && curriculo.idiomas.length > 0 && (
        <p className="m-0 text-[15px] text-[#43536b]">
          <b className="text-[#0b1f3a]">Idiomas:</b>{' '}
          {curriculo.idiomas
            .map((i) => (i.nivel ? `${i.idioma} (${i.nivel})` : i.idioma))
            .join(', ')}
        </p>
      )}
      <div className="flex flex-wrap gap-3 text-sm font-extrabold text-[#8a6d12]">
        {curriculo && (
          <Link href={`/business/curriculos/${curriculo.id}`}>Ver currículo completo ›</Link>
        )}
        {proprio ? (
          <Link href="/business/meu-espaco">Gerenciar no VL6 Business ›</Link>
        ) : (
          <Link href="/business">Abrir o VL6 Business ›</Link>
        )}
        {administra && !proprio && (
          <Link href={`/admin/pessoas/business/${memberId}`}>Corrigir no VL6 Business ›</Link>
        )}
      </div>
    </div>
  );
}
