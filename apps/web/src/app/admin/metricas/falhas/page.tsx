import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { carregarFalhasDeLogin, motivoDaFalha } from '@/modules/metricas/lib/leitura';
import { carregarErrosDoSentry } from '@/modules/metricas/lib/sentry';
import {
  AbasMetricas,
  Barras,
  FORMATO_DATA_HORA,
  Numero,
  Periodo,
  lerDias,
} from '@/modules/metricas/components/pecas';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Falhas · Gestão VL6' };

export default async function FalhasPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
}) {
  await requirePagePermission('tenant:manage');
  const dias = lerDias((await searchParams).dias);
  const [falhas, sentry] = await Promise.all([
    carregarFalhasDeLogin(dias),
    carregarErrosDoSentry(),
  ]);
  const porEmail = new Map<string, number>();
  for (const f of falhas)
    porEmail.set(f.email || '(sem e-mail)', (porEmail.get(f.email || '(sem e-mail)') ?? 0) + 1);
  const repetidos = [...porEmail.entries()]
    .map(([rotulo, valor]) => ({ rotulo, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 8);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Métricas e Auditoria</p>
          <h1 className={ui.titulo}>Falhas</h1>
        </div>
        <AjudaBotao titulo="O que aparece aqui">
          Erros do sistema registrados pelo Sentry na última semana e as tentativas de login que não
          deram certo, com o e-mail digitado, o motivo e o aparelho. Muitas tentativas no mesmo
          e-mail podem ser alguém esquecendo a senha ou alguém tentando entrar na conta de outro.
        </AjudaBotao>
      </header>
      <AbasMetricas atual="/admin/metricas/falhas" />

      <section className={ui.cartao} aria-labelledby="sistema">
        <h2 id="sistema" className={ui.subtitulo}>
          Erros do sistema (7 dias)
        </h2>
        {!sentry.ok ? (
          <p className={`${ui.texto} mt-3`}>{sentry.motivo}</p>
        ) : sentry.erros.length === 0 ? (
          <p className={`${ui.texto} mt-3`}>Nenhum erro em aberto na última semana.</p>
        ) : (
          <ul className="m-0 mt-4 grid list-none gap-2 p-0">
            {sentry.erros.map((e, i) => (
              <li key={i} className="rounded-2xl border border-[#e7dfca] bg-white px-4 py-3">
                <p className="m-0 font-semibold text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {e.titulo}
                </p>
                <p className="m-0 text-sm text-[#5b687d] [overflow-wrap:anywhere]">
                  {e.vezes} vez(es) · {e.pessoas} pessoa(s)
                  {e.ultimaVez ? ` · última em ${FORMATO_DATA_HORA.format(e.ultimaVez)}` : ''}
                  {e.onde ? ` · ${e.onde}` : ''}
                </p>
                {e.link ? (
                  <a
                    href={e.link}
                    className="text-sm font-bold underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir no Sentry
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={ui.cartao} aria-labelledby="logins">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="logins" className={ui.subtitulo}>
            Logins que falharam
          </h2>
          <Periodo atual={dias} base="/admin/metricas/falhas" />
        </div>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Numero rotulo="Tentativas" valor={falhas.length} />
          <Numero rotulo="E-mails diferentes" valor={porEmail.size} />
        </dl>
        {repetidos.length > 0 ? (
          <div className="mt-5">
            <p className={ui.rotulo}>E-mails com mais tentativas</p>
            <div className="mt-2">
              <Barras itens={repetidos} />
            </div>
          </div>
        ) : null}
        {falhas.length > 0 ? (
          <ul className="m-0 mt-5 grid list-none gap-2 p-0">
            {falhas.slice(0, 80).map((f, i) => (
              <li key={i} className="rounded-2xl border border-[#e7dfca] bg-white px-4 py-3">
                <p className="m-0 font-semibold text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {f.email || '(sem e-mail)'} · {motivoDaFalha(f.motivo)}
                </p>
                <p className="m-0 text-sm text-[#5b687d]">
                  {FORMATO_DATA_HORA.format(f.quando)}
                  {f.dispositivo ? ` · ${f.dispositivo}` : ''} · IP {f.ip}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${ui.texto} mt-4`}>Nenhuma tentativa que falhou neste período.</p>
        )}
      </section>
    </div>
  );
}
