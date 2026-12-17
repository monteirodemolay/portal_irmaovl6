import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { TopBannerForm } from '@/modules/content/components/top-banner-form';
import { topBannerFromTexts } from '@/modules/public-home/lib/top-banner';

export default async function TopBannerPage() {
  const session = await requirePagePermission('announcement:update');
  const container = createServerContainer();
  const settings = await container.repositories.tenantSettings.findByTenantId(
    session.authContext.tenantId,
  );
  const banner = topBannerFromTexts(settings?.textosInstitucionais);

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-3xl">
        <h1 className="font-display text-2xl font-semibold">Aviso do topo</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Faixa exibida no topo do site público. Esta tela é separada dos avisos internos aos
          Irmãos.
        </p>
      </div>
      <TopBannerForm banner={banner} />
    </div>
  );
}
