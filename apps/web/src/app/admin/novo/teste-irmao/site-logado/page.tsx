import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getUpcomingEventsForPortal } from '@/lib/agenda/get-upcoming-events';
import { canSeeAdministracao, isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { getCurrentSessionUnfiltered } from '@/lib/auth/get-current-session';
import {
  canSeePortalUnderConstruction,
  PORTAL_EM_APRIMORAMENTO_PATH,
} from '@/lib/auth/portal-construction-lock';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { FotoIrmao } from '../foto-irmao';
import { CabecalhoSiteCloneDeslogado } from './login-popup';
import { MenuSiteLogado } from './menu-site-logado';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Site VL6 · Portal do Irmão',
  robots: { index: false, follow: false },
};

const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';
const FACHADA_URL =
  'https://static.wixstatic.com/media/fda302_3cd6de1c638c42bc8cfa44c142220f57~mv2.jpg';
const FOTO_LUIS_WIX =
  'https://static.wixstatic.com/media/fda302_cfa344c995464d569d185b0e907c2579~mv2.jpg';

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

function dataHoraBr(data: Date | null | undefined): string | null {
  if (!data) return null;
  const valor = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(valor.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(valor);
}


function FachadaSiteClone({ boasVindas }: { boasVindas?: ReactNode }) {
  return (
    <main className="min-w-0">
      <div className="vl6-capa-inicio">
        <section className="vl6-entrada">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={FACHADA_URL}
            alt="Fachada do Templo Ivan Damasceno, da Loja Maçônica Verdadeira Luz nº 06, em Rio Verde"
            width={1152}
            height={2048}
            fetchPriority="high"
          />
        </section>
        <section className="vl6-sec vl6-capa-texto" style={{ paddingTop: 44, paddingBottom: 40 }}>
          <div className="vl6-wrap" style={{ maxWidth: 980, boxSizing: 'border-box' }}>
            <p className="vl6-eyebrow">Desde 31 de julho de 1947</p>
            <h1 className="vl6-h1">Construindo homens melhores para uma sociedade melhor.</h1>
            <div className="vl6-filete" aria-hidden="true" />
            <p className="vl6-lead" style={{ marginTop: 24, maxWidth: 720 }}>
              Loja Maçônica Verdadeira Luz nº 06, uma das mais tradicionais Oficinas da
              Maçonaria Goiana, em Rio Verde. Jurisdicionada à Grande Loja Maçônica do
              Estado de Goiás.
            </p>
          </div>
        </section>
      </div>
      {boasVindas}
    </main>
  );
}

function RodapeSiteClone({ logado }: { logado: boolean }) {
  return (
    <footer className="vl6-footer">
      <div
        className="vl6-wrap flex flex-wrap items-center justify-between gap-3 py-8"
        style={{ boxSizing: 'border-box' }}
      >
        <p className="m-0 min-w-0">Loja Maçônica Verdadeira Luz nº 06 · Rio Verde, Goiás</p>
        <nav aria-label="Rodapé do Site" className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/inicio/historia">História</Link>
          <Link href="/inicio/noticias">Notícias</Link>
          <Link href="/inicio/contato">Contato</Link>
          {logado ? <Link href="/admin/novo/teste-irmao">Área do Irmão</Link> : null}
        </nav>
      </div>
    </footer>
  );
}

/**
 * Clone da camada logada do Site, opção 1 aprovada por Luís em
 * 18/12/2026. Fica em rota paralela do Portal em construção, com a
 * trava vigente: sem virada, sem destrava e sem tocar o Site público
 * deslogado. O topo continua enxuto, só brasão, nome da Loja, foto
 * pequena do Irmão e o mesmo hambúrguer do Site.
 *
 * Login em pop-up opção 1, aprovado em 18/12/2026: deslogado, esta
 * mesma página mostra só a fachada pública e o botão Portal do Irmão
 * abre o login sem sair da página. Nenhum dado fechado é lido antes
 * da sessão. Depois do login, o servidor relê a sessão nesta rota e
 * o menu passa a trazer a Área do Irmão. A trava continua valendo:
 * sessão de quem não é Luís ou Dino cai no aviso de aprimoramento.
 * Sem virada para o www e sem ampliar o cookie de sessão nesta fatia.
 */
export default async function SiteLogadoClonePage() {
  const session = await getCurrentSessionUnfiltered();
  if (!session) {
    return (
      <>
        <style>{`@media (min-width: 760px) { .site-logado-header-in { padding-inline: 24px !important; } }`}</style>
        <CabecalhoSiteCloneDeslogado />
        <FachadaSiteClone />
        <RodapeSiteClone logado={false} />
      </>
    );
  }
  if (!(await canSeePortalUnderConstruction(session))) {
    redirect(PORTAL_EM_APRIMORAMENTO_PATH);
  }
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;

  const member =
    (session.user.memberId
      ? await safe(() => container.repositories.member.findById(session.user.memberId!))
      : null) ??
    (await safe(() =>
      container.repositories.member.findByUserId(tenantId, session.user.id),
    )) ??
    (await safe(() =>
      container.repositories.member.findByUserId(tenantId, session.authContext.uid),
    ));

  const [naoLidas, eventos] = await Promise.all([
    safe(() =>
      container.repositories.notification.countUnreadByRecipient(
        tenantId,
        session.authContext.uid,
      ),
    ),
    safe(() => getUpcomingEventsForPortal()),
  ]);

  const nome = member?.nomeCompleto ?? 'Irmão';
  const fotoUrl =
    nome === 'Luís Eduardo Monteiro Lima' ? FOTO_LUIS_WIX : (member?.fotoUrl ?? null);
  const grau = member ? MEMBER_DEGREE_LABELS[member.grau] : null;
  const proximoEvento = eventos?.[0] ?? null;
  const resumoBoasVindas = [
    proximoEvento
      ? `${proximoEvento.titulo} · ${dataHoraBr(proximoEvento.dataInicio) ?? 'data a confirmar'}`
      : 'Nenhuma sessão ou evento futuro cadastrado',
    (naoLidas ?? 0) > 0
      ? `${naoLidas} ${naoLidas === 1 ? 'aviso aguardando leitura' : 'avisos aguardando leitura'}`
      : 'Nenhum aviso pendente',
  ].join(' · ');

  return (
    <>
      <style>{`@media (min-width: 760px) { .site-logado-header-in { padding-inline: 24px !important; } }`}</style>
      <header className="vl6-header" style={{ position: 'static' }}>
        <div
          className="vl6-header-in site-logado-header-in"
          style={{ boxSizing: 'border-box', paddingInline: 14, columnGap: 10, rowGap: 10 }}
        >
          <Link
            href="/admin/novo/teste-irmao/site-logado"
            aria-label="Verdadeira Luz nº 06, Site logado"
            className="vl6-marca"
            style={{ flex: '1 1 auto' }}
          >
            <img src={BRASAO_URL} alt="" width={46} height={46} />
            <span className="min-w-0">
              <span className="vl6-marca-nome" style={{ fontSize: 19 }}>
                Verdadeira Luz nº 06
              </span>
              <span
                className="vl6-marca-sub"
                style={{ fontSize: 9.5, letterSpacing: '0.11em' }}
              >
                Loja Maçônica · Rio Verde
              </span>
            </span>
          </Link>

          <Link
            href="/admin/novo/teste-irmao"
            aria-label={`Boas-vindas de ${nome}`}
            className="relative inline-flex shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
          >
            <FotoIrmao fotoUrl={fotoUrl} nome={nome} tamanho="pequena" />
            {(naoLidas ?? 0) > 0 ? (
                <span
                  aria-label={`${naoLidas} avisos não lidos`}
                  className="absolute -right-1 -top-1 grid h-[19px] min-w-[19px] place-items-center rounded-full border-2 border-[#f7f4ec] bg-[#a33b32] px-1 text-[11px] font-extrabold leading-none text-white"
                >
                  {naoLidas}
                </span>
            ) : null}
          </Link>
          <MenuSiteLogado
            nome={nome}
            grau={grau}
            fotoUrl={fotoUrl}
            naoLidas={naoLidas ?? 0}
            gestao={{
              // Administração geral só da administração da Loja; as
              // demais portas pedem a permissão do trabalho e o caminho
              // liberado para o papel (Bibliotecário, por exemplo, não
              // alcança Publicações nem Cuidar dos Irmãos).
              administracao: canSeeAdministracao(session.role),
              evento: hasPermission(session.authContext, 'event:create'),
              publicacoes:
                (hasPermission(session.authContext, 'news:create') ||
                  hasPermission(session.authContext, 'announcement:create') ||
                  hasPermission(session.authContext, 'event:create')) &&
                isAdminPathAllowed(session.role, '/admin/publicacoes'),
              cuidarIrmaos:
                hasPermission(session.authContext, 'member:update') &&
                isAdminPathAllowed(session.role, '/admin/pessoas/irmaos'),
              guardarMemoria:
                hasPermission(session.authContext, 'archiveItem:create') &&
                isAdminPathAllowed(session.role, '/admin/acervo/publicar'),
              biblioteca: hasPermission(session.authContext, 'libraryItem:manage'),
            }}
            podePublicarPalavra={hasPermission(session.authContext, 'news:create')}
          />
        </div>
      </header>

      <FachadaSiteClone boasVindas={(
        <section
          aria-label="Boas-vindas do Irmão"
          className="mx-auto mb-10 grid w-[calc(100%-32px)] max-w-[1180px] min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-4 rounded-[22px] bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)] min-[760px]:mb-14 min-[760px]:w-[calc(100%-10%)] min-[760px]:grid-cols-[minmax(0,1fr)_auto] min-[760px]:p-6"
          style={{ boxSizing: 'border-box' }}
        >
          <div className="min-w-0">
            <strong className="font-display block text-[22px] font-semibold leading-tight [overflow-wrap:anywhere]">
              Bem-vindo, Ir∴ {nome}
            </strong>
            <span className="mt-1 block text-sm font-semibold leading-relaxed text-[#dbe4f2]">
              {resumoBoasVindas}
            </span>
          </div>
          <Link
            href="/admin/novo/teste-irmao"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#f2cf7a] px-5 font-extrabold text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf7a]"
          >
            Abrir minha área
          </Link>
        </section>
      )} />

      <RodapeSiteClone logado />
    </>
  );
}
