import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeAdministracao } from '@/lib/auth/is-admin-tier';
import { ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { canUseAdminTool } from '@/modules/admin/lib/admin-workspace';
import { loadDashboardOverview } from '@/modules/admin/lib/load-dashboard-overview';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Administração · Gestão VL6 · Verdadeira Luz nº 06',
};

const card =
  'min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
const acao =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';
const primario =
  'inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white hover:bg-[#12294d]';

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

// Etapa 6 aprovada: fila real e tarefas com nome comum. Ferramentas são
// filtradas pela permissão atual; Tesouraria, Hospitaleiro e Secretaria fora.
export default async function AdministracaoClonePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [session, dados, params] = await Promise.all([
    requireAdminAreaPage('/admin/novo/administracao', canSeeAdministracao),
    loadDashboardOverview(),
    searchParams,
  ]);
  const termo = params.q?.trim() ?? '';
  const ferramentas = ADMIN_TOOLS.filter((tool) =>
    canUseAdminTool(tool, session.authContext, session.role),
  )
    .filter(
      (tool) =>
        !/tesouraria|hospitaleiro|secretaria/i.test(`${tool.label} ${tool.group} ${tool.href}`),
    )
    .filter(
      (tool) =>
        !termo ||
        normalizar(`${tool.label} ${tool.group} ${tool.description ?? ''}`).includes(
          normalizar(termo),
        ),
    );
  const principais = [
    {
      href: '/admin/novo#evento',
      rotulo: 'Publicar pelo Evento',
      detalhe: 'Registrar, fotos, prévias e publicar.',
    },
    {
      href: '/admin/pessoas/irmaos',
      rotulo: 'Cuidar dos Irmãos',
      detalhe: 'Cadastro, acesso, cargo, Gestão e honrarias.',
    },
    {
      href: '/admin/acervo/publicar',
      rotulo: 'Guardar na Memória',
      detalhe: 'Documento, foto e vídeo vinculados.',
    },
    {
      href: '/admin/acervo/biblioteca/emprestimos',
      rotulo: 'Biblioteca administrativa',
      detalhe: 'Fila, empréstimo e catálogo.',
    },
    {
      href: '/admin/conhecimento',
      rotulo: 'Formação por grau',
      detalhe: 'Cursos, materiais e revisão.',
    },
    {
      href: '/admin/conteudo/avisos',
      rotulo: 'Avisos e comunicação',
      detalhe: 'Aviso aos Irmãos e Aviso do topo, sem confundir.',
    },
    {
      href: '/admin/novo/administracao/usuario-teste',
      rotulo: 'Conta teste do Irmão comum',
      detalhe: 'Entrar como Irmão comum, sem aparecer nas listas.',
    },
    {
      href: '/admin/configuracoes/auditoria',
      rotulo: 'Configurar e auditoria',
      detalhe: 'Técnica atrás e trilha das ações.',
    },
  ].filter((item) =>
    // Publicar pelo Evento mora na Gestão, fora do diretório de
    // ferramentas: entra só com a permissão de criar evento, sem atalho.
    item.href === '/admin/novo/administracao/usuario-teste'
      ? hasPermission(session.authContext, 'user:manage') &&
        hasPermission(session.authContext, 'member:manage')
      : item.href.startsWith('/admin/novo')
        ? hasPermission(session.authContext, 'event:create')
        : ferramentas.some(
            (tool) =>
              item.href.startsWith(tool.href) || tool.href.startsWith(item.href.split('#')[0]!),
          ),
  );
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Gestão VL6</span>
        <h1 className={`${titulo} mt-3`}>Administração</h1>
        <p className={texto}>
          Fila curta do que precisa de atenção e tarefas com nome comum, para outro Irmão publicar
          sem treinamento longo.
        </p>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar tarefa, Irmão, livro, documento ou publicação"
            aria-label="Buscar na Administração"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          <button type="submit" className={primario}>
            Buscar
          </button>
          <Link href="/admin/novo" className={acao}>
            Gestão VL6
          </Link>
        </form>
      </section>

      <section className={card}>
        <h2 className={titulo}>Fila de conferência</h2>
        {dados.tasks.length ? (
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {dados.tasks.slice(0, 12).map((tarefa) => (
              <Link
                key={`${tarefa.href}-${tarefa.label}`}
                href={tarefa.href}
                className="min-w-0 rounded-2xl bg-[#f7f1df] p-4 hover:bg-[#f1e7cd]"
              >
                <span className={selo}>
                  {tarefa.kind}
                  {tarefa.count !== null ? ` · ${tarefa.count}` : ''}
                </span>
                <strong className="mt-2 block text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {tarefa.label}
                </strong>
                <span className="mt-1 block text-sm leading-relaxed text-[#43536b]">
                  {tarefa.detail}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl bg-[#f7f1df] p-4 text-[15px] text-[#43536b]">
            Nenhuma pendência na fila agora.
          </p>
        )}
        {dados.failures.length ? (
          <p className={texto}>
            Algumas consultas não responderam: {dados.failures.join(', ')}. Nada foi alterado por
            esta conferência.
          </p>
        ) : null}
      </section>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {principais.map((item) => (
          <article
            key={item.href}
            className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3`}
          >
            <h2 className="font-display text-xl font-bold leading-tight text-[#0b1f3a]">
              {item.rotulo}
            </h2>
            <p className={texto}>{item.detalhe}</p>
            <Link href={item.href} className={`${primario} justify-self-start`}>
              Abrir
            </Link>
          </article>
        ))}
      </section>

      <section className={card}>
        <h2 className={titulo}>Tarefas permitidas</h2>
        <p className={texto}>
          {ferramentas.length} caminho(s) liberado(s) para o seu acesso. Permissões atuais
          preservadas.
        </p>
        <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          {ferramentas.slice(0, 80).map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="min-w-0 rounded-2xl border border-[#e7dfca] p-4 hover:bg-[#f7f1df]"
            >
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
                {tool.group}
              </span>
              <strong className="mt-1 block text-[#0b1f3a] [overflow-wrap:anywhere]">
                {tool.label}
              </strong>
              {tool.description ? (
                <span className="mt-1 block text-sm leading-relaxed text-[#43536b]">
                  {tool.description}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
