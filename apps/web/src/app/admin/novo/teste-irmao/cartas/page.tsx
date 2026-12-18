import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { isOnlineOpen } from '@/modules/cripta/lib/online-opening';
import { card, linkAcao, linkPrimario, safe, selo, texto, titulo, vazio } from '../etapa2-ui';
import { AbasEtapas } from '../etapas-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Minhas cartas · Portal do Irmão · Verdadeira Luz nº 06',
  robots: { index: false, follow: false },
};

// Etapa 5 aprovada: resumo real e protegido. Nenhuma regra da Cripta muda;
// escrita, abertura e comprovante continuam nos caminhos restritos atuais.
export default async function CartasIrmaoPage() {
  const session = await requireSession();
  const tenantId = session.authContext.tenantId;
  const member = await safe(() =>
    createServerContainer().repositories.member.findByUserId(tenantId, session.user.id),
  );
  const ativo = member?.situacao === 'ativo';
  const podeEnsaiar = hasPermission(session.authContext, 'tenant:manage');
  const resumo = ativo
    ? await safe(async () => {
        const db = getAdminFirestore();
        const [aberta, cartas, rascunho] = await Promise.all([
          isOnlineOpen(tenantId),
          db.collection('criptaOnlineCapsulesV1').where('uid', '==', session.user.id).get(),
          db
            .collection('criptaOnlineDraftsV1')
            .doc(tenantId)
            .collection('users')
            .doc(session.user.id)
            .get(),
        ]);
        return {
          aberta,
          quantidade: cartas.docs.filter(
            (doc) => doc.data().tenantId === tenantId && doc.data().status === 'ready',
          ).length,
          rascunho: rascunho.exists && rascunho.data()?.status !== 'deleted',
        };
      })
    : null;
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Cartas e Cripta</span>
        <h1 className={`${titulo} mt-3`}>Minhas cartas</h1>
        <p className={texto}>
          Uso real simples e protegido, separado de demonstração e laboratório.
        </p>
        <div className="mt-4">
          <AbasEtapas ativa="/admin/novo/teste-irmao/cartas" />
        </div>
      </section>
      {!ativo ? (
        <section className={card}>
          <p className={vazio}>Esta área é reservada ao Irmão ativo.</p>
        </section>
      ) : (
        <>
          <section className="min-w-0 rounded-3xl bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)]">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">
              Área restrita
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold">
              {resumo?.aberta ? 'Escrita aberta' : 'Escrita fechada no momento'}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f3]">
              {resumo
                ? `${resumo.quantidade} carta(s) guardada(s)${resumo.rascunho ? ' · rascunho salvo' : ''}. Confirmação antes de ação sensível e auditoria preservada.`
                : 'Não foi possível conferir o resumo agora. O caminho restrito continua disponível.'}
            </p>
            <div className="mt-4 flex min-w-0 flex-wrap gap-2">
              <Link
                href="/cripta/minhas-cartas"
                className="inline-flex min-h-11 items-center rounded-full bg-[#c9a45c] px-5 text-sm font-extrabold text-[#0b1f3a]"
              >
                {resumo?.aberta ? 'Escrever ou continuar' : 'Abrir com confirmação'}
              </Link>
              <Link
                href="/cripta/liberadas"
                className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 text-sm font-extrabold text-white"
              >
                Cartas liberadas
              </Link>
              <Link
                href="/cripta/painel"
                className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 text-sm font-extrabold text-white"
              >
                Painel da Cripta
              </Link>
            </div>
          </section>
          <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            <article className={card}>
              <span className={selo}>Uso real</span>
              <h2 className={`${titulo} mt-3`}>Cripta da Loja</h2>
              <p className={texto}>
                Somente o que foi liberado para o seu cadastro, pelos caminhos atuais de guarda e
                abertura.
              </p>
              <Link href="/cripta/painel" className={`${linkPrimario} mt-4`}>
                Abrir uso real
              </Link>
            </article>
            <article className={card}>
              <span className={selo}>Separado</span>
              <h2 className={`${titulo} mt-3`}>Demonstração e laboratório</h2>
              <p className={texto}>
                {podeEnsaiar
                  ? 'Ensaios fora do caminho diário, sem tocar dados reais.'
                  : 'Ensaios reservados à Administração, fora do caminho diário.'}
              </p>
              {podeEnsaiar ? (
                <p className="m-0 mt-4 flex flex-wrap gap-2">
                  <Link href="/admin/cripta/demonstracao" className={linkAcao}>
                    Demonstração
                  </Link>
                  <Link href="/admin/cripta/laboratorio" className={linkAcao}>
                    Laboratório
                  </Link>
                </p>
              ) : null}
            </article>
          </section>
        </>
      )}
    </div>
  );
}
