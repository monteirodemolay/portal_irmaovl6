import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { editorialHref, splitPalavraENoticias } from '@/modules/content/lib/palavra-do-veneravel';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { PublicPalavraPopup } from '@/modules/public-home/components/public-palavra-popup';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Palavra e Notícias · Portal do Irmão · Verdadeira Luz nº 06',
};

// Etapa 1 do Portal do Irmão, Palavra e Notícias aprovadas por Luís em
// 18/12/2026: mesmo padrão de leitura do Site da Loja, Palavra separada
// de Notícias, autor identificado no próprio cartão e compartilhar em
// linha de jornal abaixo do conteúdo. O link de publicação do Venerável
// não muda e nada é publicado por esta tela.

const card =
  'rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
const vazio = 'mt-2 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';
const linkAcao =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function dataBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

function resumo(item: { subtitulo?: string | null; conteudoHtml: string }): string {
  const base = item.subtitulo?.trim() || item.conteudoHtml.replace(/<[^>]*>/g, ' ');
  const limpo = base.replace(/\s+/g, ' ').trim();
  return limpo.length > 280 ? `${limpo.slice(0, 280).trim()}…` : limpo;
}

export default async function PalavraENoticiasIrmaoPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();

  const [newsPage, board] = await Promise.all([
    safe(() => container.useCases.listPublishedNews.execute(ctx.tenantId, { limit: 30 })),
    hasPermission(ctx, 'boardTerm:read')
      ? safe(() => container.useCases.getActiveBoard.execute(ctx))
      : Promise.resolve(null),
  ]);

  const { palavra, noticias } = splitPalavraENoticias(newsPage?.items ?? []);
  const palavraAtual = palavra[0] ?? null;
  const veneravel = board?.seats.find((seat) => seat.assignment.cargo === 'veneravel_mestre');

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Palavra e Notícias</span>
        <h1 className={`${titulo} mt-3`}>Leitura da Loja</h1>
        <p className={texto}>
          A Palavra do Venerável e as Notícias da Loja no mesmo padrão de leitura do Site, cada uma
          em sua editoria.
        </p>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          <Link href="/admin/novo/teste-irmao" className={linkAcao}>
            Voltar às boas-vindas
          </Link>
          <Link href="/admin/novo/teste-irmao/agenda" className={linkAcao}>
            Agenda
          </Link>
          <Link href="/admin/novo/teste-irmao/avisos" className={linkAcao}>
            Avisos
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Palavra do Venerável</span>
        {palavraAtual ? (
          <>
            <h2 className={`${titulo} mt-3`}>{palavraAtual.titulo}</h2>
            {dataBr(palavraAtual.dataPublicacao) ? (
              <p className="m-0 mt-1 text-sm font-bold text-[#687386]">
                {dataBr(palavraAtual.dataPublicacao)}
              </p>
            ) : null}
            {resumo(palavraAtual) ? <p className={texto}>{resumo(palavraAtual)}</p> : null}
            <div className="mt-4 min-w-0 border-t border-[#e7dfca] pt-4">
              <strong className="block text-[#0b1f3a]">
                {veneravel?.member.nomeCompleto ?? 'Venerável Mestre'}
              </strong>
              <span className="block text-[11px] font-extrabold uppercase tracking-wide text-[#8a6d12]">
                Venerável Mestre{board ? ` · Gestão ${board.term.nome}` : ''}
              </span>
              {/* Lema da Gestão 2026/2027 (B7): some sozinho na próxima Gestão. */}
              {board?.term.nome.includes('2026/2027') ? (
                <span className="block text-sm italic text-[#687386]">
                  Fortalecendo Laços, Construindo o Futuro
                </span>
              ) : null}
            </div>
            <p className="m-0 mt-4 flex flex-wrap gap-2">
              <PublicPalavraPopup
                variante="portal"
                titulo={palavraAtual.titulo}
                conteudoHtml={palavraAtual.conteudoHtml}
                excerpt={palavraAtual.subtitulo ?? ''}
                href={editorialHref(palavraAtual)}
                anterioresHref="/palavra-do-veneravel"
                veneravelNome={veneravel?.member.nomeCompleto ?? 'Venerável Mestre'}
                gestaoNome={board?.term.nome ?? null}
                fotoUrl={veneravel?.member.fotoUrl ?? palavraAtual.imagemCapaUrl}
                dataLabel={dataBr(palavraAtual.dataPublicacao) ?? ''}
              />
              <Link href="/inicio/palavra-do-veneravel" className={linkAcao}>
                Consultar o arquivo
              </Link>
            </p>
            <PublicShare path={editorialHref(palavraAtual)} titulo={palavraAtual.titulo} />
          </>
        ) : (
          <>
            <p className={vazio}>
              Nenhuma Palavra publicada ainda. Assim que o Venerável Mestre publicar, ela aparece
              aqui e nas boas-vindas do Portal.
            </p>
            <p className="m-0 mt-3">
              <Link href="/inicio/palavra-do-veneravel" className={linkAcao}>
                Consultar o arquivo
              </Link>
            </p>
          </>
        )}
      </section>

      <section className={card}>
        <span className={selo}>Notícias internas</span>
        <h2 className={`${titulo} mt-3`}>Para os Irmãos</h2>
        {noticias.length === 0 ? (
          <p className={vazio}>Nenhuma notícia publicada ainda.</p>
        ) : (
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {noticias.slice(0, 6).map((noticia) => (
              <article
                key={noticia.id}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start rounded-2xl bg-[#f7f1df] p-4"
              >
                <p className="m-0 text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
                  {noticia.categoria || 'Notícias'} · Redação
                  {dataBr(noticia.dataPublicacao) ? ` · ${dataBr(noticia.dataPublicacao)}` : ''}
                </p>
                <Link
                  href={editorialHref(noticia)}
                  className="mt-2 block text-[17px] font-extrabold leading-snug text-[#0b1f3a] underline decoration-[#c9a227] decoration-2 underline-offset-4"
                >
                  {noticia.titulo}
                </Link>
                {resumo(noticia) ? <p className={texto}>{resumo(noticia)}</p> : null}
                <PublicShare path={editorialHref(noticia)} titulo={noticia.titulo} />
              </article>
            ))}
          </div>
        )}
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href="/noticias" className={linkAcao}>
            Todas as notícias do Portal
          </Link>
          <Link href="/inicio/noticias" className={linkAcao}>
            Notícias no Site da Loja
          </Link>
        </p>
      </section>
    </div>
  );
}
