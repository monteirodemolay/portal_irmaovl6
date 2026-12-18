import Link from 'next/link';
import { resolveEffectivePublication } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  AbasEtapa2,
  card,
  linkAcao,
  linkPrimario,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conta e privacidade · Portal do Irmão · Verdadeira Luz nº 06' };

// Conta e privacidade no clone: o estado real da autorização do Irmão, campo
// por campo, lido da mesma fonte que o perfil usa. Alterar continua no
// caminho existente de Configurações, sem botão decorativo que não grava.
const BLOCOS: { chave: string; rotulo: string; detalhe: string }[] = [
  { chave: 'apresentacao', rotulo: 'Apresentação', detalhe: 'Texto de apresentação no perfil' },
  { chave: 'profissional', rotulo: 'Profissão e vínculo', detalhe: 'Profissão, empresa e formação' },
  { chave: 'empresa', rotulo: 'Negócios', detalhe: 'Empresas e serviços publicados' },
  { chave: 'informacoesPessoais', rotulo: 'Informações pessoais', detalhe: 'Interesses e cidade de exibição' },
  { chave: 'competencias', rotulo: 'Competências', detalhe: 'Competências declaradas' },
  { chave: 'servicos', rotulo: 'Serviços', detalhe: 'Serviços oferecidos' },
  { chave: 'afiliacoes', rotulo: 'Afiliações', detalhe: 'Associações e vínculos voluntários' },
  { chave: 'informacoesMaconicas', rotulo: 'Vivência maçônica', detalhe: 'Lojas visitadas e interesses' },
  { chave: 'memoriaFotografica', rotulo: 'Memória fotográfica', detalhe: 'Fotografias do Acervo identificadas' },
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

  const member = await safe(() => container.repositories.member.findByUserId(ctx.tenantId, ctx.uid));
  const settings = member
    ? await safe(() => container.repositories.publicationSettings.findByMemberId(ctx.tenantId, member.id))
    : null;
  const efetivo = resolveEffectivePublication(settings);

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
      <span className="shrink-0 rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold text-[#f3d98b]">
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
        <p className={texto}>
          Você decide, campo por campo, o que outro Irmão logado pode ver.
        </p>
        <div className="mt-4">
          <AbasEtapa2 ativa="/admin/novo/teste-irmao/conta" />
        </div>
        {!member ? (
          <p className={vazio}>
            Sua conta ainda não está vinculada a um cadastro de Irmão. Fale
            com a Secretaria da Loja para vincular seu usuário ao seu registro.
          </p>
        ) : !efetivo.open ? (
          <p className={vazio}>
            Seu perfil voluntário está fechado para outros Irmãos neste
            momento. Os dados institucionais da Loja continuam no cadastro.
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
          <Link href="/configuracoes#perfil-diretorio" className={linkPrimario}>
            Alterar privacidade
          </Link>
          <Link href="/admin/novo/teste-irmao/editar-perfil" className={linkAcao}>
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
        <span className={selo}>Avisos</span>
        <h2 className={`${titulo} mt-3`}>Preferências e acesso</h2>
        <p className={texto}>
          Preferências de avisos importantes no mesmo lugar da conta, sem
          telas espalhadas. Senha, sessões, termos de uso e privacidade
          reunidos na Conta.
        </p>
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href="/admin/novo/teste-irmao/avisos" className={linkPrimario}>
            Configurar avisos
          </Link>
          <Link href="/configuracoes" className={linkAcao}>
            Abrir acesso e termos
          </Link>
          <Link href="/irmaos/configuracoes/termos-e-privacidade" className={linkAcao}>
            Termos e privacidade
          </Link>
        </p>
      </section>
    </div>
  );
}
