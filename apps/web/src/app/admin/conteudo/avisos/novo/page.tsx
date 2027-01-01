import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { createAnnouncementAction } from '@/modules/content/actions/content-actions';
import { AnnouncementForm } from '@/modules/content/components/announcement-form';
import { TopBannerForm } from '@/modules/content/components/top-banner-form';
import { topBannerFromTexts } from '@/modules/content/lib/top-banner';
import { SendTargetedNotificationForm } from '@/modules/notification/components/send-targeted-notification-form';
import { EscolhaDoAviso, type OpcaoDeAviso } from './escolha-do-aviso';

/**
 * Um só caminho para qualquer aviso (documento 41). Cada opção só aparece a
 * quem tem a permissão dela, e cada ação confere de novo no servidor.
 */
export default async function NewAnnouncementPage({
  searchParams,
}: {
  searchParams: Promise<{ para?: string }>;
}) {
  const session = await requirePagePermission([
    'announcement:create',
    'notification:manage',
    'announcement:update',
  ]);
  const ctx = session.authContext;
  const { para } = await searchParams;

  const opcoes: OpcaoDeAviso[] = [];
  if (hasPermission(ctx, 'announcement:create'))
    opcoes.push({
      chave: 'todos',
      titulo: 'Todos os Irmãos',
      texto: 'Aparece no Portal do Irmão',
      formulario: <AnnouncementForm action={createAnnouncementAction} publishOnSave />,
    });
  if (hasPermission(ctx, 'notification:manage'))
    opcoes.push({
      chave: 'irmaos',
      titulo: 'Irmãos escolhidos',
      texto: 'Notificação só para quem você indicar',
      formulario: <SendTargetedNotificationForm />,
    });
  if (hasPermission(ctx, 'announcement:update')) {
    const settings = await createServerContainer().repositories.tenantSettings.findByTenantId(
      ctx.tenantId,
    );
    opcoes.push({
      chave: 'site',
      titulo: 'Visitantes do Site',
      texto: 'Faixa no topo do Site, uma por vez',
      formulario: <TopBannerForm banner={topBannerFromTexts(settings?.textosInstitucionais)} />,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="vl6-titulo-tela">Novo aviso</h1>
      <EscolhaDoAviso
        key={para}
        opcoes={opcoes}
        inicial={opcoes.some((opcao) => opcao.chave === para) ? para! : opcoes[0]!.chave}
      />
    </div>
  );
}
