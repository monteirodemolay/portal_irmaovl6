import Link from 'next/link';
import { notFound } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeAdministracao, canSeeGestao } from '@/lib/auth/is-admin-tier';
import {
  ADMIN_AREA_ORDER,
  ADMIN_AREAS,
  type AdminWorkspaceArea,
} from '@/modules/admin/lib/admin-tool-directory';
import { buildGestaoArea, type AdminLink } from '@/modules/admin/lib/admin-workspace';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';

export const dynamic = 'force-dynamic';

function isArea(value: string): value is AdminWorkspaceArea {
  return (ADMIN_AREA_ORDER as string[]).includes(value);
}

export async function generateMetadata({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  return {
    title: isArea(area) ? `${ADMIN_AREAS[area].title} · Gestão VL6` : 'Gestão VL6',
  };
}

function ListaDeTelas({ itens }: { itens: AdminLink[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
      {itens.map((item) => (
        <li key={item.href} className="min-w-0">
          <Link href={item.href} className={`${ui.link} block h-full`}>
            <span className={ui.linkTitulo}>{item.label}</span>
            {item.description ? <span className={ui.linkTexto}>{item.description}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Página de uma área da Gestão VL6: telas principais, demais telas e uso
 * eventual, todas vindas do registro único `ADMIN_TOOLS` e filtradas pela
 * sessão. Cada tela mantém a própria verificação de permissão no servidor.
 */
export default async function GestaoAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (!isArea(area)) notFound();
  const session = await requireAdminAreaPage(`/admin/novo/${area}`, canSeeGestao);
  const pagina = buildGestaoArea(area, session.authContext, session.role);

  // A Publicação pelo Evento e a conta teste do Irmão comum moram na
  // Gestão (fora do registro de /admin), com a mesma regra de antes.
  const extrasPublicar =
    area === 'publicar' &&
    hasPermission(session.authContext, 'event:create') &&
    hasPermission(session.authContext, 'event:read')
      ? [
          {
            href: '/admin/novo/evento',
            label: 'Publicar pelo Evento',
            description: 'Registrar uma vez e publicar agenda, notícia, aviso e chamado.',
          },
        ]
      : [];
  const extrasSistema =
    area === 'portal-sistema' &&
    canSeeAdministracao(session.role) &&
    hasPermission(session.authContext, 'user:manage') &&
    hasPermission(session.authContext, 'member:manage')
      ? [
          {
            href: '/admin/novo/administracao/usuario-teste',
            label: 'Conta teste do Irmão comum',
            description: 'Ver o Portal como um Irmão comum, sem aparecer nas listas.',
          },
        ]
      : [];

  const principais = [...extrasPublicar, ...pagina.principais];
  const mais = [...pagina.mais, ...extrasSistema];
  if (principais.length + mais.length + pagina.eventual.length === 0) notFound();

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section className={ui.cartao}>
        <p className={ui.rotulo}>Gestão VL6</p>
        <h1 className={`${ui.titulo} mt-2`}>{pagina.title}</h1>
        <p className={`${ui.texto} mt-2`}>{pagina.description}</p>
      </section>

      {principais.length > 0 && (
        <section className={ui.cartao} aria-labelledby="principais">
          <h2 id="principais" className={ui.subtitulo}>
            Principais
          </h2>
          <div className="mt-4">
            <ListaDeTelas itens={principais} />
          </div>
        </section>
      )}

      {mais.length > 0 && (
        <section className={ui.cartao} aria-labelledby="mais">
          <h2 id="mais" className={ui.subtitulo}>
            Mais nesta área
          </h2>
          <div className="mt-4">
            <ListaDeTelas itens={mais} />
          </div>
        </section>
      )}

      {pagina.eventual.length > 0 && (
        <details className={ui.cartao}>
          <summary className="font-display flex min-h-11 cursor-pointer items-center text-2xl font-bold text-[#0b1f3a]">
            Uso eventual
          </summary>
          <p className={`${ui.texto} mt-2`}>
            Conferências, lixeiras, migrações e diagnóstico. Cada tela mantém as próprias
            confirmações antes de executar.
          </p>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
            {pagina.eventual.map((grupo) => (
              <div key={grupo.section} className="min-w-0">
                <h3 className={ui.rotulo}>{grupo.section}</h3>
                <div className="mt-3">
                  <ListaDeTelas itens={grupo.items} />
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
