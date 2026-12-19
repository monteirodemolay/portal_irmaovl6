import Link from 'next/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { TEST_MEMBER_NAME, TEST_USER_EMAIL } from '@/lib/auth/test-user';
import { TestUserPanel } from '@/modules/identity-access/components/test-user-panel';

export const dynamic = 'force-dynamic';

export default async function UsuarioTestePage() {
  const session = await requireSession();
  const permissions = session.authContext.permissions;
  const allowed = permissions.includes('user:manage') && permissions.includes('member:manage');

  if (!allowed) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 text-[#17365d]">
        <h1 className="text-3xl font-bold">Conta teste do Irmão comum</h1>
        <p className="mt-4 leading-7">
          Esta conferência é reservada à Administração com gestão de usuários e de Irmãos.
        </p>
        <Link className="mt-6 inline-block font-bold underline" href="/admin/novo/portal-sistema">
          Voltar à Administração
        </Link>
      </main>
    );
  }

  const container = createServerContainer();
  const user = await container.repositories.user.findByEmail(
    session.authContext.tenantId,
    TEST_USER_EMAIL,
  );
  const exists = Boolean(user && user.contaTeste === true && user.memberId);
  const blocked = user?.statusConta === 'blocked';

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 text-[#17365d] sm:py-12">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a7b2d]">
        Gestão VL6 · Conferência
      </p>
      <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">
        Conta teste do Irmão comum
      </h1>
      <p className="mt-4 leading-7">
        Conta técnica para ver o Portal exatamente como um Irmão comum, sem Administração, sem
        Gestão VL6 e sem publicar a Palavra. Ela não representa um Irmão da Loja.
      </p>

      <section className="mt-7 rounded-3xl border border-[#d8c49a] bg-white p-5 shadow-sm sm:p-7">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9a7b2d]">Nome</dt>
            <dd className="mt-1 font-semibold">{TEST_MEMBER_NAME}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9a7b2d]">E-mail</dt>
            <dd className="mt-1 break-all font-semibold">{TEST_USER_EMAIL}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9a7b2d]">Papel</dt>
            <dd className="mt-1 font-semibold">Irmão comum, Companheiro Maçom</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-[0.12em] text-[#9a7b2d]">Estado</dt>
            <dd className="mt-1 font-semibold">
              {!exists ? 'Ainda não criada' : blocked ? 'Bloqueada' : 'Ativa'}
            </dd>
          </div>
        </dl>

        <div className="mt-7 border-t border-[#eadfc7] pt-6">
          <TestUserPanel exists={exists} blocked={blocked} />
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-[#f7f1e3] p-5 leading-7 sm:p-7">
        <h2 className="text-xl font-bold">Como entrar sem perder sua conta</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Crie a conta ou gere uma nova senha e guarde a senha mostrada uma única vez.</li>
          <li>Abra uma janela anônima ou outro navegador no celular ou computador.</li>
          <li>
            Entre em{' '}
            <a className="font-bold underline" href="https://portal.vl6.com.br/portal">
              portal.vl6.com.br/portal
            </a>{' '}
            com o e-mail acima e a senha guardada.
          </li>
          <li>Confira Boas-vindas, menu, Agenda, Biblioteca, Conhecimento, Cartas e Sair.</li>
          <li>Quando terminar, volte aqui e bloqueie a conta teste.</li>
        </ol>
        <p className="mt-4 text-sm">
          A conta fica fora da Comunidade, dos aniversários, das contagens, dos negócios, das
          notificações em massa e das listas administrativas comuns. Criação, nova senha, bloqueio e
          reativação ficam registrados em auditoria, sem registrar a senha. Para não deixar rastro
          operacional, não confirme presença, não peça empréstimo e não publique negócio com esta
          conta, ou desfaça a ação ao terminar a conferência.
        </p>
      </section>

      <Link className="mt-7 inline-block font-bold underline" href="/admin/novo/portal-sistema">
        Voltar à Administração
      </Link>
    </main>
  );
}
