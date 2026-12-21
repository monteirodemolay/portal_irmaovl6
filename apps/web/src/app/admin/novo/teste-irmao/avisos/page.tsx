import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { CentralNotificacoes } from '@/modules/notification/components/central-notificacoes';
import { separarNotificacoes } from '@/modules/notification/lib/central-notificacoes';
import { card, titulo } from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificações · Portal do Irmão · Verdadeira Luz nº 06' };

/**
 * Central de Notificações única do Portal (aprovada por Luís em
 * 21/12/2026, docs/architecture/32). Substitui a Central antiga (/avisos,
 * que agora traz para cá) e a tela "Só o que importa". Abriu, ficou lido;
 * o que exige ciência fica no topo até "Estou ciente"; as lidas somem
 * em 15 dias.
 */
export default async function NotificacoesPage() {
  const session = await requireSession();
  const container = createServerContainer();
  const ctx = session.authContext;
  const [pagina, avisos] = await Promise.all([
    container.useCases.listMyNotifications.execute(ctx, { limit: 100 }),
    hasPermission(ctx, 'announcement:read')
      ? container.useCases.listActiveAnnouncements.execute(ctx.tenantId).catch(() => [])
      : Promise.resolve([]),
  ]);
  const agora = new Date();
  const central = separarNotificacoes(pagina.items, agora, avisos);
  const haNaoLidas = pagina.items.some((n) => !n.lida && !n.archivedAt);

  return (
    <section className={card}>
      <h1 className={`${titulo} text-3xl`}>Notificações</h1>
      <p className="m-0 mt-1 text-sm text-[#687386]">
        {haNaoLidas
          ? 'Tudo o que chegou já está como lido.'
          : 'Só o que pede a sua atenção chega aqui.'}
      </p>
      <div className="mt-5">
        <CentralNotificacoes inicial={central} haNaoLidas={haNaoLidas} />
      </div>
    </section>
  );
}
