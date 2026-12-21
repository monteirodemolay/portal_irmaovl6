import Link from '@/components/link';
import type { Event } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KIND_LABELS } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { card, formatarData, linkAcao, safe, selo, texto, titulo, vazio } from '../etapa2-ui';
import { EnviarFotos, MinhaContribuicao } from './formularios';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { ArchiveContributionForm } from '@/modules/archive/components/archive-contribution-form';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Contribuir com fotos · Portal do Irmão · Verdadeira Luz nº 06',
};

const DIA = 24 * 60 * 60 * 1000;

/**
 * Contribuições do Irmão (decisão de Luís, 19/12/2026): em qualquer sessão
 * ou evento, o Irmão aponta o evento e manda as fotos que tem. Vai direto
 * para o álbum do Portal, sem moderação, e só quem enviou corrige a
 * legenda ou apaga. Contribuição fica só no Portal do Irmão.
 */
export default async function ContribuirPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string }>;
}) {
  const session = await requireSession();
  const { evento: eventoId } = await searchParams;
  const tenantId = session.authContext.tenantId;
  const c = createServerContainer();
  const agora = new Date();

  const [eventos, member] = await Promise.all([
    safe(() =>
      c.repositories.event.listInRange(tenantId, new Date(agora.getTime() - 365 * DIA), agora),
    ),
    findOwnMember(session),
  ]);
  const passados = (eventos ?? [])
    .filter((e: Event) => !e.deletedAt && e.dataInicio <= agora)
    .sort((a, b) => b.dataInicio.getTime() - a.dataInicio.getTime());
  const escolhido = eventoId ? (passados.find((e) => e.id === eventoId) ?? null) : null;
  const minhas = member
    ? ((await safe(() => c.repositories.archiveContribution.listByMember(tenantId, member.id))) ??
      [])
    : [];
  const nomeEvento = new Map(passados.map((e) => [e.id, e.titulo]));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Contribuir</span>
        <h1 className={`${titulo} mt-3`}>Contribuir</h1>
        <p className={texto}>
          Tem uma foto, um documento ou uma lembrança da história da Loja? Escolha o que vai mandar.
          Só os Irmãos veem.
        </p>
        {/* Fase 4 (21/12/2026): as duas formas de contribuir numa página só. */}
        <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          <a
            href="#fotos"
            className="grid min-w-0 content-start gap-1 rounded-2xl border-2 border-[#0b1f3a] bg-white p-4 hover:bg-[#f7f1df]"
          >
            <strong className="font-display text-xl font-bold text-[#0b1f3a]">
              Fotos de um evento
            </strong>
            <span className="text-sm leading-relaxed text-[#43536b]">
              Entram direto no álbum, e só você corrige a legenda ou apaga.
            </span>
          </a>
          <a
            href="#documento"
            className="grid min-w-0 content-start gap-1 rounded-2xl border border-[#e7dfca] bg-white p-4 hover:bg-[#f7f1df]"
          >
            <strong className="font-display text-xl font-bold text-[#0b1f3a]">
              Documento, vídeo ou lembrança
            </strong>
            <span className="text-sm leading-relaxed text-[#43536b]">
              Para o que não é de um evento só. Fica registrado na hora para a Loja.
            </span>
          </a>
        </div>
      </section>

      {escolhido ? (
        <section id="fotos" className={card}>
          <p className="m-0 text-xs font-extrabold uppercase tracking-wide text-[#8a6d1f]">
            {EVENT_KIND_LABELS[escolhido.tipo] ?? escolhido.tipo} ·{' '}
            {formatarData(escolhido.dataInicio)}
          </p>
          <h2 className="font-display m-0 mt-1 text-xl font-bold text-[#0b1f3a]">
            {escolhido.titulo}
          </h2>
          <EnviarFotos eventId={escolhido.id} />
          <Link href="/admin/novo/teste-irmao/contribuir" className={`${linkAcao} mt-4`}>
            Escolher outra sessão
          </Link>
        </section>
      ) : (
        <section id="fotos" className={card}>
          <h2 className="font-display m-0 text-xl font-bold text-[#0b1f3a]">
            Fotos de um evento: qual sessão ou evento?
          </h2>
          {passados.length === 0 ? (
            <p className={vazio}>Nenhuma sessão ou evento no último ano.</p>
          ) : (
            <ul className="m-0 mt-3 grid list-none gap-2 p-0">
              {passados.slice(0, 40).map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/admin/novo/teste-irmao/contribuir?evento=${e.id}`}
                    className="flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e7dfca] px-4 py-2 hover:bg-[#f7f1df]"
                  >
                    <span className="min-w-0 font-extrabold text-[#0b1f3a]">{e.titulo}</span>
                    <span className="text-sm text-[#6b7a90]">
                      {EVENT_KIND_LABELS[e.tipo] ?? e.tipo} · {formatarData(e.dataInicio)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section id="documento" className={card}>
        <h2 className="font-display m-0 text-xl font-bold text-[#0b1f3a]">
          Documento, vídeo ou lembrança
        </h2>
        <p className={texto}>
          Um documento antigo, um vídeo, uma foto avulsa ou uma história contada. Fica registrado na
          hora, e só os Irmãos veem.
        </p>
        <div className="mt-4">
          <ArchiveContributionForm />
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display m-0 text-xl font-bold text-[#0b1f3a]">Minhas contribuições</h2>
        {minhas.length === 0 ? (
          <p className={vazio}>Você ainda não enviou nada. Quando enviar, aparece aqui.</p>
        ) : (
          <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
            {minhas.slice(0, 60).map((m) => (
              <li key={m.id} className="min-w-0 rounded-2xl border border-[#e7dfca] p-3">
                {m.arquivoUrl && m.arquivoTipo?.startsWith('image/') ? (
                  // Foto do próprio Irmão, já hospedada no armazenamento do Portal.
                  <img
                    src={m.arquivoUrl}
                    alt={m.descricao || 'Foto enviada'}
                    className="aspect-video w-full rounded-xl object-cover"
                  />
                ) : null}
                <p className="m-0 mt-2 text-xs text-[#6b7a90]">
                  {(m.eventId && nomeEvento.get(m.eventId)) || m.titulo} · enviada em{' '}
                  {formatarData(m.createdAt)}
                </p>
                <MinhaContribuicao
                  id={m.id}
                  legenda={m.descricao === 'Foto enviada por um Irmão.' ? '' : m.descricao}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
