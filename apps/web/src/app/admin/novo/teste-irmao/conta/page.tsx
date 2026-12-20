import Link from 'next/link';
import { resolveEffectivePublication } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { ChangePasswordForm } from '@/modules/identity-access/components/change-password-form';
import { DeleteAccountSection } from '@/modules/identity-access/components/delete-account-section';
import { MfaEnrollmentPanel } from '@/modules/identity-access/components/mfa-enrollment-panel';
import { PersonalizationPreferences } from '@/modules/identity-access/components/personalization-preferences';
import { GoogleConnectionCard } from '@/modules/integrations/components/google-connection-card';
import { NotificationPreferenceForm } from '@/modules/notification/components/notification-preference-form';
import { EDITAR_PERFIL_PATH } from '@/lib/membership/portal-paths';
import { card, linkAcao, linkPrimario, safe, selo, texto, titulo, vazio } from '../etapa2-ui';
import { findOwnMember } from '@/lib/membership/find-own-member';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conta e privacidade · Portal do Irmão · Verdadeira Luz nº 06' };

// Conta e privacidade: o estado real da autorização do Irmão, campo por
// campo, lido da mesma fonte que o perfil usa. Desde 20/12/2026 (ficha
// única) a Conta reúne também o que ficava nas Configurações antigas:
// senha, verificação em duas etapas, avisos, Google Agenda, termos,
// exclusão da conta e aparência. A privacidade se altera no Editar perfil.
const BLOCOS: { chave: string; rotulo: string; detalhe: string }[] = [
  { chave: 'apresentacao', rotulo: 'Apresentação', detalhe: 'Texto de apresentação no perfil' },
  {
    chave: 'profissional',
    rotulo: 'Profissão e vínculo',
    detalhe: 'Profissão, empresa e formação',
  },
  { chave: 'empresa', rotulo: 'Negócios', detalhe: 'Empresas e serviços publicados' },
  {
    chave: 'informacoesPessoais',
    rotulo: 'Informações pessoais',
    detalhe: 'Interesses e cidade de exibição',
  },
  { chave: 'competencias', rotulo: 'Competências', detalhe: 'Competências declaradas' },
  { chave: 'servicos', rotulo: 'Serviços', detalhe: 'Serviços oferecidos' },
  { chave: 'afiliacoes', rotulo: 'Afiliações', detalhe: 'Associações e vínculos voluntários' },
  {
    chave: 'informacoesMaconicas',
    rotulo: 'Vivência maçônica',
    detalhe: 'Datas maçônicas e caminho na Loja',
  },
  {
    chave: 'memoriaFotografica',
    rotulo: 'Memória fotográfica',
    detalhe: 'Fotografias do Acervo identificadas',
  },
];

const RESTRITOS = [
  { rotulo: 'Endereço completo', detalhe: 'Próprio Irmão e Administração' },
  { rotulo: 'CIM e observações internas', detalhe: 'Administração' },
  { rotulo: 'Ano de nascimento', detalhe: 'Nunca para outro Irmão, aniversário somente dia e mês' },
  { rotulo: 'Grau filosófico', detalhe: 'Só Mestre Maçom, opcional e autorizado' },
];

export default async function ContaIrmaoPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();

  const member = await findOwnMember(session);
  const settings = member
    ? await safe(() =>
        container.repositories.publicationSettings.findByMemberId(ctx.tenantId, member.id),
      )
    : null;
  const efetivo = resolveEffectivePublication(settings);
  const [preference, connection] = await Promise.all([
    safe(() => container.repositories.notificationPreference.findByUserId(ctx.tenantId, ctx.uid)),
    safe(() => container.repositories.googleCalendarConnection.findByUserId(ctx.tenantId, ctx.uid)),
  ]);
  const channels = preference?.canaisHabilitados ?? ['interno'];

  const canais: { rotulo: string; visivel: boolean }[] = [
    { rotulo: 'Telefone', visivel: efetivo.contacts.telefone },
    { rotulo: 'WhatsApp', visivel: efetivo.contacts.whatsapp },
    { rotulo: 'E-mail', visivel: efetivo.contacts.email },
    { rotulo: 'Instagram', visivel: efetivo.externalLinks.instagram },
    { rotulo: 'Facebook', visivel: efetivo.externalLinks.facebook },
    { rotulo: 'LinkedIn', visivel: efetivo.externalLinks.linkedin },
    { rotulo: 'Currículo Lattes', visivel: efetivo.externalLinks.lattes },
    { rotulo: 'Site', visivel: efetivo.externalLinks.site },
  ];

  function estado(visivel: boolean) {
    return visivel ? (
      <span className="shrink-0 rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold text-white">
        Visível para Irmãos
      </span>
    ) : (
      <span className="shrink-0 rounded-full border border-[#d8c98f] px-3 py-1 text-xs font-extrabold text-[#687386]">
        Oculto
      </span>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Minha conta</span>
        <h1 className={`${titulo} mt-3`}>Conta e privacidade</h1>
        <p className={texto}>Você decide, campo por campo, o que outro Irmão logado pode ver.</p>
        <div className="mt-4"></div>
        {!member ? (
          <p className={vazio}>
            Sua conta ainda não está vinculada a um cadastro de Irmão. Fale com a Secretaria da Loja
            para vincular seu usuário ao seu registro.
          </p>
        ) : !efetivo.open ? (
          <p className={vazio}>
            Seu perfil voluntário está fechado para outros Irmãos neste momento. Os dados
            institucionais da Loja continuam no cadastro.
          </p>
        ) : null}
      </section>

      <section className={card}>
        <span className={selo}>Visível para Irmãos</span>
        <h2 className={`${titulo} mt-3`}>Blocos do perfil</h2>
        <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
          {BLOCOS.map((bloco) => (
            <li
              key={bloco.chave}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f7f1df] p-4"
            >
              <span className="min-w-0">
                <strong className="block text-[15px] text-[#0b1f3a]">{bloco.rotulo}</strong>
                <span className="text-sm text-[#43536b]">{bloco.detalhe}</span>
              </span>
              {estado(Boolean(efetivo.blocks[bloco.chave as keyof typeof efetivo.blocks]))}
            </li>
          ))}
        </ul>
        <h2 className={`${titulo} mt-5`}>Contato e redes</h2>
        <p className={texto}>Cada canal com autorização própria.</p>
        <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
          {canais.map((canal) => (
            <li
              key={canal.rotulo}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f7f1df] p-4"
            >
              <strong className="min-w-0 text-[15px] text-[#0b1f3a]">{canal.rotulo}</strong>
              {estado(canal.visivel)}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href={`${EDITAR_PERFIL_PATH}#privacidade`} className={linkPrimario}>
            Alterar privacidade
          </Link>
          <Link href={EDITAR_PERFIL_PATH} className={linkAcao}>
            Editar Perfil
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Sempre restrito</span>
        <h2 className={`${titulo} mt-3`}>Fora do perfil de outro Irmão</h2>
        <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
          {RESTRITOS.map((item) => (
            <li
              key={item.rotulo}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e7dfca] p-4"
            >
              <span className="min-w-0">
                <strong className="block text-[15px] text-[#0b1f3a]">{item.rotulo}</strong>
                <span className="text-sm text-[#43536b]">{item.detalhe}</span>
              </span>
              <span className="shrink-0 rounded-full border border-[#d8c98f] px-3 py-1 text-xs font-extrabold text-[#687386]">
                Restrito
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <span className={selo}>Acesso</span>
        <h2 className={`${titulo} mt-3`}>Conta e segurança</h2>
        <p className={texto}>
          E-mail de entrar no Portal: <strong className="break-all">{session.user.email}</strong>
        </p>
        <details className="mt-4 rounded-2xl border border-[#e7dfca] p-4">
          <summary className="cursor-pointer text-[15px] font-extrabold text-[#0b1f3a]">
            Alterar senha
          </summary>
          <div className="pt-4">
            <ChangePasswordForm />
          </div>
        </details>
        <details className="mt-3 rounded-2xl border border-[#e7dfca] p-4">
          <summary className="cursor-pointer text-[15px] font-extrabold text-[#0b1f3a]">
            Verificação em duas etapas
          </summary>
          <div className="pt-4">
            <MfaEnrollmentPanel />
          </div>
        </details>
      </section>

      <section className={card}>
        <span className={selo}>Avisos</span>
        <h2 className={`${titulo} mt-3`}>Por onde receber os avisos</h2>
        <div className="mt-4">
          <NotificationPreferenceForm canaisHabilitados={channels} />
        </div>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href="/admin/novo/teste-irmao/avisos" className={linkAcao}>
            Ver avisos
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Agenda</span>
        <h2 className={`${titulo} mt-3`}>Google Agenda</h2>
        <div className="mt-4">
          <GoogleConnectionCard connection={connection} />
        </div>
      </section>

      <section className={card}>
        <span className={selo}>Seus dados</span>
        <h2 className={`${titulo} mt-3`}>Termos, privacidade e exclusão</h2>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href="/irmaos/configuracoes/termos-e-privacidade" className={linkAcao}>
            Termos e privacidade
          </Link>
        </p>
        <details className="mt-4 rounded-2xl border border-[#e7dfca] p-4">
          <summary className="cursor-pointer text-[15px] font-extrabold text-[#0b1f3a]">
            Excluir a conta de acesso
          </summary>
          <p className={texto}>
            Remove o acesso e os dados pessoais ligados à conta, preservando os registros
            institucionais que precisam permanecer.
          </p>
          <div className="pt-4">
            <DeleteAccountSection email={session.user.email} />
          </div>
        </details>
      </section>

      <section className={card}>
        <span className={selo}>Aparência</span>
        <h2 className={`${titulo} mt-3`}>Aparência e acessibilidade</h2>
        <div className="mt-4">
          <PersonalizationPreferences />
        </div>
      </section>
    </div>
  );
}
