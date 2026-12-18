import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { NotificationPreferenceForm } from '@/modules/notification/components/notification-preference-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Avisos · Portal do Irmão · Verdadeira Luz nº 06' };

// Etapa 1 do Portal do Irmão, Avisos aprovados por Luís em 18/12/2026:
// caixa única, agrupada por assunto, só com o que pede atenção. Avisos
// oficiais ativos e notificações reais do próprio Irmão, sem inventar
// aviso. A escolha de como receber fica na mesma tela, usando a
// preferência real já existente na conta.

const card =
  'rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
const vazio =
  'mt-2 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';
const linkAcao =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function dataHora(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

const GRUPOS = [
  { chave: 'loja', rotulo: 'Avisos da Loja' },
  { chave: 'agenda', rotulo: 'Sessões e agenda' },
  { chave: 'leitura', rotulo: 'Palavra e Notícias' },
  { chave: 'conta', rotulo: 'Sua conta' },
] as const;

function grupoDoTipo(tipo: string): (typeof GRUPOS)[number]['chave'] {
  if (tipo === 'event') return 'agenda';
  if (tipo === 'news') return 'leitura';
  if (tipo === 'announcement') return 'loja';
  return 'conta';
}

export default async function AvisosIrmaoPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();

  const [announcements, notificationsPage, preference] = await Promise.all([
    hasPermission(ctx, 'announcement:read')
      ? safe(() => container.useCases.listActiveAnnouncements.execute(ctx.tenantId))
      : Promise.resolve(null),
    safe(() => container.useCases.listMyNotifications.execute(ctx, { limit: 100 })),
    safe(() =>
      container.repositories.notificationPreference.findByUserId(ctx.tenantId, ctx.uid),
    ),
  ]);

  const oficiais = announcements ?? [];
  const minhas = (notificationsPage?.items ?? []).filter(
    (item) =>
      !item.archivedAt &&
      (!item.lida || item.important || (item.requiresAcknowledgement && !item.acknowledgedAt)),
  );
  const canais = preference?.canaisHabilitados ?? ['interno'];
  const total = oficiais.length + minhas.length;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Avisos</span>
        <h1 className={`${titulo} mt-3`}>Só o que importa</h1>
        <p className={texto}>
          Uma caixa única, agrupada por assunto, apenas com o que pede a sua
          atenção. A escolha de como receber fica nesta mesma tela, logo
          abaixo.
        </p>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          <Link href="/admin/novo/teste-irmao" className={linkAcao}>
            Voltar às boas-vindas
          </Link>
          <Link href="/admin/novo/teste-irmao/agenda" className={linkAcao}>
            Agenda
          </Link>
          <Link href="/admin/novo/teste-irmao/palavra-e-noticias" className={linkAcao}>
            Palavra e Notícias
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Para sua atenção</span>
        <h2 className={`${titulo} mt-3`}>Avisos da Loja</h2>
        {total === 0 ? (
          <p className={vazio}>Nenhum aviso importante ativo no momento.</p>
        ) : (
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
            {oficiais.length > 0 ? (
              <div className="min-w-0">
                <h3 className="m-0 text-sm font-extrabold uppercase tracking-wide text-[#8a6d12]">
                  Avisos oficiais
                </h3>
                <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
                  {oficiais.map((aviso) => (
                    <article key={aviso.id} className="min-w-0 rounded-2xl bg-[#f7f1df] p-4">
                      <strong className="block text-[#0b1f3a]">{aviso.titulo}</strong>
                      {aviso.descricao ? <p className={texto}>{aviso.descricao}</p> : null}
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {GRUPOS.map((grupo) => {
              const itens = minhas.filter((item) => grupoDoTipo(item.tipo) === grupo.chave);
              if (itens.length === 0) return null;
              return (
                <div key={grupo.chave} className="min-w-0">
                  <h3 className="m-0 text-sm font-extrabold uppercase tracking-wide text-[#8a6d12]">
                    {grupo.rotulo}
                  </h3>
                  <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
                    {itens.map((item) => (
                      <article
                        key={item.id}
                        className="min-w-0 rounded-2xl border border-[#e7dfca] p-4"
                      >
                        <strong className="block text-[#0b1f3a]">{item.titulo}</strong>
                        <p className={texto}>{item.mensagem}</p>
                        <p className="m-0 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-[#687386]">
                          {dataHora(item.createdAt) ? <span>{dataHora(item.createdAt)}</span> : null}
                          {!item.lida ? <span className="text-[#8a6d12]">Não lido</span> : null}
                          {item.important ? <span className="text-[#8a6d12]">Importante</span> : null}
                          {item.requiresAcknowledgement && !item.acknowledgedAt ? (
                            <span className="text-[#8a6d12]">Exige ciência</span>
                          ) : null}
                        </p>
                        {item.link && item.actionLabel ? (
                          <p className="m-0 mt-3">
                            <Link href={item.link} className={linkAcao}>
                              {item.actionLabel}
                            </Link>
                          </p>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className={texto}>
          Ler, arquivar e dar ciência continuam na Central de Avisos atual,
          sem perder nenhum aviso já recebido.
        </p>
        <p className="m-0 mt-3">
          <Link href="/avisos" className={linkAcao}>
            Abrir a Central de Avisos
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Na mesma tela</span>
        <h2 className={`${titulo} mt-3`}>Como você quer receber</h2>
        <p className={texto}>
          A Central de Avisos do Portal fica sempre ativa para avisos
          oficiais e comunicações essenciais. Os demais canais são escolha
          sua e ficam salvos na sua conta.
        </p>
        <div className="mt-4 min-w-0">
          <NotificationPreferenceForm canaisHabilitados={canais} />
        </div>
      </section>
    </div>
  );
}
