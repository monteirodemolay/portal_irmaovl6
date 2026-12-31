import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { acontecimentoPublicado, hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { ArchiveEventAlbum } from '@/modules/archive/components/archive-event-album';
import { loadEventAlbum } from '@/modules/archive/lib/load-event-album';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { card, formatarData, linkAcao, linkPrimario, texto, vazio } from '../../../etapa2-ui';
import { CabecalhoPorta } from '../../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Álbum · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

// Álbum do evento dentro do Portal novo (fase 2, 21/12/2026). Usa o mesmo
// carregador e o mesmo visualizador da tela antiga /acervo/eventos/[id],
// com as mesmas regras de publicação e de nível de acesso. Ajuste de capa
// e notícias ligadas continuam na tela antiga, aberta pelo link abaixo.
export default async function MemoriaAlbumPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const session = await requireSession();
  const { eventId } = await params;
  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  if (
    !event ||
    event.tenantId !== session.authContext.tenantId ||
    event.deletedAt ||
    !acontecimentoPublicado(event)
  )
    notFound();

  const album = await loadEventAlbum(container, session.authContext, session.role, eventId);
  const midias = album?.media ?? [];
  const temDownload = midias.some((m) => m.allowDownload);
  const podeAjustar = hasPermission(session.authContext, 'archiveMedia:update');
  const detalhe = [formatarData(event.dataInicio), event.local].filter(Boolean).join(' · ');

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta nome={event.titulo} descricao={detalhe}>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href={`${MEMORIA_BASE}/fotos`} className={linkAcao}>
            Voltar aos álbuns
          </Link>
          <Link href={`/eventos/${event.id}/enviar-fotos`} className={linkPrimario}>
            Enviar fotos deste evento
          </Link>
          {midias.length && temDownload ? (
            <a href={`/api/acervo/eventos/${event.id}/zip`} className={linkAcao}>
              Baixar tudo em ZIP
            </a>
          ) : null}
          {podeAjustar ? (
            <Link href={`/acervo/eventos/${event.id}`} className={linkAcao}>
              Ajustar capa e notícias
            </Link>
          ) : null}
        </p>
        {album?.boardTermId && album.boardTermNome ? (
          <p className={texto}>
            Gestão:{' '}
            <Link
              href={`${MEMORIA_BASE}/gestoes/${album.boardTermId}`}
              className="font-extrabold text-[#8a6d12] hover:underline"
            >
              {album.boardTermNome}
            </Link>
          </p>
        ) : null}
      </CabecalhoPorta>
      <section className={card}>
        {midias.length ? (
          <ArchiveEventAlbum media={midias} />
        ) : (
          <p className={vazio}>Este evento ainda não tem fotos ou vídeos publicados.</p>
        )}
      </section>
    </div>
  );
}
