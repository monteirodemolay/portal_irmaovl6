import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { PUBLICAR_HREF } from '@/modules/admin/lib/admin-tool-directory';
import { buildGestaoAreas, podeAbrirPublicar } from '@/modules/admin/lib/admin-workspace';
import { loadDashboardOverview } from '@/modules/admin/lib/load-dashboard-overview';
import { MODULOS_GESTAO } from '@/modules/admin/lib/modulos-gestao';
import { totalPendente } from '@/modules/admin/lib/painel-numeros';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { IconeModulo } from '@/modules/admin/components/icone-modulo';
import { hasPermission } from '@vl6/domain';
import { carregarAvisosDeSeguranca, totalDeAvisos } from '@/modules/metricas/lib/avisos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Gestão VL6' };

function primeiroNome(nome: string | null | undefined): string | null {
  const partes = nome?.trim().split(/\s+/) ?? [];
  return partes[0] ?? null;
}

/**
 * Entrada da Gestão VL6 (19/12/2026, segunda versão): um card por módulo
 * que o Irmão pode usar, conforme os perfis dele, uma coisa de cada vez.
 * O Venerável vê a Palavra em destaque no topo, porque publica toda semana.
 */
export default async function GestaoEntradaPage() {
  const [session, dados] = await Promise.all([
    requireAdminAreaPage('/admin/novo', canSeeGestao),
    loadDashboardOverview(),
  ]);
  const container = createServerContainer();
  const [membro, podePalavra, avisos] = await Promise.all([
    container.repositories.member
      .findByUserId(session.authContext.tenantId, session.user.id)
      .catch(() => null),
    podePublicarPalavraDoVeneravel(session.authContext),
    hasPermission(session.authContext, 'tenant:manage')
      ? carregarAvisosDeSeguranca(session.authContext.tenantId).catch(() => null)
      : Promise.resolve(null),
  ]);
  const ehVeneravel = session.perfis.includes('veneravel');
  const nome = primeiroNome(membro?.nomeCompleto);
  const modulos = buildGestaoAreas(session.authContext, session.role);
  const publicar = podeAbrirPublicar(session.authContext, session.role);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-accent m-0 text-xs font-semibold uppercase tracking-[0.18em]">
            Gestão VL6
          </p>
          <h1 className="vl6-titulo-tela mt-1">
            {nome ? `Ir∴ ${nome}, o que vamos cuidar agora?` : 'O que vamos cuidar agora?'}
          </h1>
        </div>
        <AjudaBotao titulo="Como usar a Gestão">
          O botão Publicar serve para tudo que é novo. Cada card é um módulo. Toque no que quer
          fazer: ele abre um painel só daquele assunto, com os números, o que está pendente e as
          telas. O número no card mostra o que espera por você. Em toda tela há um botão como este
          para explicar o passo.
        </AjudaBotao>
      </header>

      {podePalavra && ehVeneravel ? (
        <Link
          href="/palavra-do-veneravel/publicar"
          className="flex min-h-[132px] flex-col justify-between rounded-3xl bg-[#c9a24a] p-6 text-[#0b1f3a] shadow-[0_14px_34px_rgba(16,36,63,0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b1f3a]"
        >
          <span className="text-xs font-bold uppercase tracking-[0.18em]">Toda semana</span>
          <span className="font-display text-3xl font-semibold">
            Publicar a Palavra do Venerável
          </span>
          <span className="text-sm font-semibold">
            Tema, texto e foto. A formatação é automática.
          </span>
        </Link>
      ) : null}

      {publicar ? (
        <Link
          href={PUBLICAR_HREF}
          className="flex min-h-[92px] items-center gap-4 rounded-3xl bg-[#0b1f3a] p-5 text-white shadow-[0_10px_24px_rgba(16,36,63,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a24a]"
        >
          <IconeModulo modulo="publicar" />
          <span className="min-w-0">
            <span className="font-display block text-2xl font-semibold leading-tight">
              Publicar
            </span>
            <span className="mt-1 block text-xs leading-snug text-white/80">
              Sessão, evento, aviso, arte ou texto, por um caminho só.
            </span>
          </span>
        </Link>
      ) : null}

      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4">
        {podePalavra && !ehVeneravel ? (
          <li>
            <Link
              href="/palavra-do-veneravel/publicar"
              className="flex h-full min-h-[140px] flex-col justify-between rounded-3xl bg-[#8a6d12] p-5 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a24a]"
            >
              <IconeModulo modulo="palavra" />
              <span>
                <span className="font-display block text-xl font-semibold leading-tight">
                  Palavra do Venerável
                </span>
                <span className="mt-1 block text-xs text-white/80">Publicar a desta semana</span>
              </span>
            </Link>
          </li>
        ) : null}
        {modulos.map((modulo) => {
          const pendente =
            modulo.key === 'administracao'
              ? totalPendente(dados, modulo.key) + (avisos ? totalDeAvisos(avisos) : 0)
              : totalPendente(dados, modulo.key);
          const unica = modulo.total === 1 ? (modulo.principais[0] ?? modulo.mais[0]) : null;
          return (
            <li key={modulo.key}>
              <Link
                href={unica?.href ?? modulo.href}
                className="relative flex h-full min-h-[140px] flex-col justify-between rounded-3xl p-5 text-white shadow-[0_10px_24px_rgba(16,36,63,0.12)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a24a]"
                style={{ backgroundColor: MODULOS_GESTAO[modulo.key].cor }}
              >
                <span className="flex items-start justify-between gap-2">
                  <IconeModulo modulo={modulo.key} />
                  {pendente > 0 ? (
                    <span
                      className="rounded-full bg-[#c9a24a] px-2.5 py-0.5 text-sm font-bold text-[#0b1f3a]"
                      aria-label={`${pendente} pendentes`}
                    >
                      {pendente}
                    </span>
                  ) : null}
                </span>
                <span>
                  <span className="font-display block text-xl font-semibold leading-tight">
                    {modulo.title}
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-white/80">
                    {modulo.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="text-muted m-0 text-sm">
        <Link href="/admin/novo/teste-irmao" className="font-semibold underline">
          Portal do Irmão
        </Link>
        {' · '}
        <a href="https://www.vl6.com.br/" className="font-semibold underline">
          Site VL6
        </a>
      </p>
    </div>
  );
}
